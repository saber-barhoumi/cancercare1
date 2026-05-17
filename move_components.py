import os
import re
import shutil

src_app_dir = r"C:\Users\saber\Desktop\cancercare1\frontend\src\app"

component_files = []
for root, dirs, files in os.walk(src_app_dir):
    for file in files:
        if file.endswith('.component.ts') or file.endswith('.page.ts'):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                if '@Component' in f.read():
                    component_files.append(path)

moves = []

def get_new_dir(filepath, base_name_no_ext):
    rel_dir = os.path.dirname(os.path.relpath(filepath, src_app_dir)).replace(os.sep, '/')
    parts = rel_dir.split('/') if rel_dir != '.' else []
    
    new_dir = os.path.dirname(filepath)
    comp_name = base_name_no_ext.replace('.component', '').replace('.page', '')
    
    if parts and parts[0] == 'shared':
        if 'layout' not in parts and 'components' not in parts and 'ui' not in parts and 'notifications' not in parts and 'toast' not in parts:
            new_dir = os.path.join(src_app_dir, 'shared', 'components')
            
    if os.path.basename(new_dir) != comp_name:
        new_dir = os.path.join(new_dir, comp_name)
        
    return new_dir

for filepath in component_files:
    base_name = os.path.basename(filepath)
    base_name_no_ext = base_name[:-3]
    
    new_dir = get_new_dir(filepath, base_name_no_ext)
    new_filepath = os.path.join(new_dir, base_name)
    
    if new_filepath != filepath:
        moves.append({
            'old_ts': filepath,
            'new_ts': new_filepath,
            'old_html': filepath.replace('.ts', '.html'),
            'new_html': new_filepath.replace('.ts', '.html'),
            'old_css': filepath.replace('.ts', '.css'),
            'new_css': new_filepath.replace('.ts', '.css'),
            'comp_name': base_name_no_ext,
            'old_dir': os.path.dirname(filepath),
            'new_dir': new_dir
        })

print(f"Planning to move {len(moves)} components.")
for m in moves[:5]:
    print(m['old_ts'], '->', m['new_ts'])

