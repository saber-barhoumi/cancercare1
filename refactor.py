import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    if '@Component' not in content:
        return
        
    changed = False
    
    base_name = os.path.basename(filepath)
    name_without_ext = base_name[:-3] # remove .ts
    html_filename = name_without_ext + '.html'
    css_filename = name_without_ext + '.css'
    
    dir_path = os.path.dirname(filepath)
    html_filepath = os.path.join(dir_path, html_filename)
    css_filepath = os.path.join(dir_path, css_filename)
    
    new_content = content
    
    # Match template using backticks
    template_pattern = re.compile(r'template:\s*`([\s\S]*?)`(\s*,|\s*(?=\}))')
    t_match = template_pattern.search(new_content)
    
    # Also support single quotes or double quotes if no backtick template
    if not t_match:
        template_pattern = re.compile(r'template:\s*\'([\s\S]*?)\'(\s*,|\s*(?=\}))')
        t_match = template_pattern.search(new_content)
    if not t_match:
        template_pattern = re.compile(r'template:\s*"([\s\S]*?)"(\s*,|\s*(?=\}))')
        t_match = template_pattern.search(new_content)

    if t_match:
        template_content = t_match.group(1)
        with open(html_filepath, 'w', encoding='utf-8') as f:
            f.write(template_content.strip() + '\n')
            
        replacement = f"templateUrl: './{html_filename}'"
        if ',' in t_match.group(2):
            replacement += ','
        else:
            replacement += '\n'
            
        new_content = new_content[:t_match.start()] + replacement + new_content[t_match.end():]
        changed = True

    # Match styles using backticks in array
    styles_pattern = re.compile(r'styles:\s*\[\s*`([\s\S]*?)`\s*\](\s*,|\s*(?=\}))')
    s_match = styles_pattern.search(new_content)
    
    # Support single/double quotes in array
    if not s_match:
        styles_pattern = re.compile(r'styles:\s*\[\s*\'([\s\S]*?)\'\s*\](\s*,|\s*(?=\}))')
        s_match = styles_pattern.search(new_content)
    if not s_match:
        styles_pattern = re.compile(r'styles:\s*\[\s*"([\s\S]*?)"\s*\](\s*,|\s*(?=\}))')
        s_match = styles_pattern.search(new_content)
        
    if s_match:
        styles_content = s_match.group(1)
        with open(css_filepath, 'w', encoding='utf-8') as f:
            f.write(styles_content.strip() + '\n')
            
        replacement = f"styleUrls: ['./{css_filename}']"
        if ',' in s_match.group(2):
            replacement += ','
        else:
            replacement += '\n'
            
        new_content = new_content[:s_match.start()] + replacement + new_content[s_match.end():]
        changed = True

    if changed:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Refactored: {filepath}")

def main():
    start_dir = r"C:\Users\saber\Desktop\cancercare1\frontend\src\app"
    count = 0
    for root, dirs, files in os.walk(start_dir):
        for file in files:
            if file.endswith('.ts') and not file.endswith('.spec.ts'):
                try:
                    process_file(os.path.join(root, file))
                    count += 1
                except Exception as e:
                    print(f"Error processing {file}: {e}")
    print(f"Processed {count} ts files.")

if __name__ == '__main__':
    main()
