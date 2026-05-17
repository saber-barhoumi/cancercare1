import os
import re
import shutil

src_app_dir = r"C:\Users\saber\Desktop\cancercare1\frontend\src\app"

# 1. Find all components and other TS files
all_ts_files = []
components = []
for root, dirs, files in os.walk(src_app_dir):
    for file in files:
        if file.endswith('.ts') and not file.endswith('.spec.ts'):
            path = os.path.join(root, file)
            all_ts_files.append(path)
            if file.endswith('.component.ts') or file.endswith('.page.ts'):
                with open(path, 'r', encoding='utf-8') as f:
                    if '@Component' in f.read():
                        components.append(path)

def get_new_path(filepath):
    # Rule 2: Move to proper packages
    rel_dir = os.path.dirname(os.path.relpath(filepath, src_app_dir)).replace(os.sep, '/')
    parts = rel_dir.split('/') if rel_dir != '.' else []
    
    base_name = os.path.basename(filepath)
    base_name_no_ext = base_name[:-3]
    comp_name = base_name_no_ext.replace('.component', '').replace('.page', '')
    
    # default to current dir
    target_rel_dir = list(parts)
    
    # If the file is in root app folder (e.g. app.component.ts), it stays there!
    # Wait, user said: "No component files should remain directly inside any parent folder."
    # Wait, "Do NOT leave any component in root app folder."
    # app.component.ts is special in Angular. The user says "Do NOT leave any component in root app folder."
    # If we move app.component.ts, it might break bootstrapping. Let's assume app.component.ts is excluded, or we move it to core?
    if base_name == 'app.component.ts':
        target_rel_dir = ['core', 'app']
    else:
        # Check rule assignments
        is_auth = 'auth' in parts or 'login' in comp_name or 'register' in comp_name or 'password' in comp_name or 'email' in comp_name
        is_home = 'home' in parts or comp_name == 'home'
        is_patient = 'patient' in parts or 'medical' in comp_name
        is_doctor = 'doctor' in parts or 'prescription' in comp_name
        is_admin = 'admin' in parts or 'audit' in comp_name
        is_shared = 'shared' in parts or comp_name in ['header', 'footer', 'chatbot']
        
        # Override based on user specifics
        if is_auth:
            target_rel_dir = ['features', 'auth', 'pages'] # or just features/auth
        elif is_home:
            target_rel_dir = ['features', 'home']
        elif is_patient:
            target_rel_dir = ['modules', 'patient', 'pages'] if 'pages' in parts else ['modules', 'patient']
        elif is_doctor:
            target_rel_dir = ['modules', 'doctor', 'pages'] if 'pages' in parts else ['modules', 'doctor']
        elif is_admin:
            target_rel_dir = ['modules', 'admin', 'pages'] if 'pages' in parts else ['modules', 'admin']
        elif is_shared:
            if 'layout' in parts:
                target_rel_dir = ['shared', 'layout']
            elif 'ui' in parts:
                target_rel_dir = ['shared', 'ui']
            else:
                target_rel_dir = ['shared', 'components']
        else:
            # If still in features root, move to features/comp_name
            if 'features' in parts and len(parts) == 1:
                target_rel_dir = ['features', comp_name]
    
    # Ensure it's in its own folder named after the component
    if not target_rel_dir or target_rel_dir[-1] != comp_name:
        target_rel_dir.append(comp_name)
        
    new_dir = os.path.join(src_app_dir, *target_rel_dir)
    return os.path.join(new_dir, base_name)

moves = {} # old_path -> new_path

for path in components:
    new_path = get_new_path(path)
    if new_path != path:
        moves[path] = new_path

print(f"Components to move: {len(moves)}")

# For importing we need to map old TS paths (without .ts) to new TS paths (without .ts)
import_moves = {os.path.splitext(k)[0]: os.path.splitext(v)[0] for k, v in moves.items()}

# We also need to map ALL non-component TS files (routes, models, etc) that we are NOT moving
# wait, what if we move routes? The user didn't ask to move routing files. 
# "Update routing files accordingly (app.routes.ts + feature routes)."
# So only components are moving.

def resolve_import_path(current_file_dir, import_path):
    # import_path is like '../home/home.component'
    # returns absolute path without .ts
    return os.path.normpath(os.path.join(current_file_dir, import_path))

def get_relative_import(from_file, to_file):
    # from_file is absolute path of the NEW location of importing file
    # to_file is absolute path of the NEW location of imported file (without .ts)
    from_dir = os.path.dirname(from_file)
    rel_path = os.path.relpath(to_file, from_dir).replace(os.sep, '/')
    if not rel_path.startswith('.'):
        rel_path = './' + rel_path
    return rel_path

# Update all TS files
for ts_file in all_ts_files:
    # If the file itself is moving, its "new" location is moves.get(ts_file, ts_file)
    new_file_loc = moves.get(ts_file, ts_file)
    
    with open(ts_file, 'r', encoding='utf-8') as f:
        content = f.read()
        
    changed = False
    
    # Find all imports: import { ... } from './some-path';
    # Or export * from './some-path';
    # Or loadComponent: () => import('./some-path')
    import_pattern = re.compile(r'(import|export)([\s\S]*?from\s*|\s*\(\s*)[\'"](\.[^\'"]+)[\'"]')
    
    def replacer(match):
        global changed
        prefix = match.group(1) + match.group(2)
        imp_path = match.group(3)
        
        # Absolute path of the imported module
        abs_imported = resolve_import_path(os.path.dirname(ts_file), imp_path)
        
        # Is the imported module moving?
        if abs_imported in import_moves:
            # Yes, compute new relative path
            new_imported_abs = import_moves[abs_imported]
            new_rel_path = get_relative_import(new_file_loc, new_imported_abs)
            changed = True
            return f"{prefix}'{new_rel_path}'"
        else:
            # If the current file is moving, but imported file is NOT moving,
            # we must update the relative path to point to the OLD location of the imported file!
            if new_file_loc != ts_file:
                new_rel_path = get_relative_import(new_file_loc, abs_imported)
                if new_rel_path != imp_path:
                    changed = True
                    return f"{prefix}'{new_rel_path}'"
        
        return match.group(0)

    new_content = import_pattern.sub(replacer, content)
    
    if changed:
        with open(ts_file, 'w', encoding='utf-8') as f:
            f.write(new_content)

# Now physically move the files
for old_ts, new_ts in moves.items():
    old_dir = os.path.dirname(old_ts)
    new_dir = os.path.dirname(new_ts)
    
    if not os.path.exists(new_dir):
        os.makedirs(new_dir)
        
    # move .ts
    shutil.move(old_ts, new_ts)
    # move .html
    old_html = old_ts.replace('.ts', '.html')
    new_html = new_ts.replace('.ts', '.html')
    if os.path.exists(old_html):
        shutil.move(old_html, new_html)
    # move .css
    old_css = old_ts.replace('.ts', '.css')
    new_css = new_ts.replace('.ts', '.css')
    if os.path.exists(old_css):
        shutil.move(old_css, new_css)
        
print("Reorganization complete!")
