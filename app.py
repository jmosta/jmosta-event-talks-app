import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import hashlib
from flask import Flask, jsonify, render_template, request
import time

app = Flask(__name__)

# In-memory cache variables
CACHE_EXPIRY = 600  # Cache for 10 minutes
cache_data = None
cache_time = 0

def fetch_and_parse_feed():
    global cache_data, cache_time
    now = time.time()
    
    # Check if cached data is still valid
    if cache_data and (now - cache_time < CACHE_EXPIRY):
        return cache_data

    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    entry_ns = '{http://www.w3.org/2005/Atom}'
    entries = root.findall(f'{entry_ns}entry')
    
    updates = []
    
    for entry in entries:
        date_str = entry.find(f'{entry_ns}title').text
        updated_str = entry.find(f'{entry_ns}updated').text
        link_elem = entry.find(f'{entry_ns}link')
        link_url = link_elem.attrib.get('href', '') if link_elem is not None else ''
        content_html = entry.find(f'{entry_ns}content').text
        
        if not content_html:
            continue
            
        soup = BeautifulSoup(content_html, 'html.parser')
        
        current_type = None
        current_blocks = []
        
        # Iterate over HTML contents to split by <h3>
        for child in soup.contents:
            if child.name == 'h3':
                if current_type and current_blocks:
                    add_update(updates, date_str, updated_str, link_url, current_type, current_blocks)
                current_type = child.get_text().strip()
                current_blocks = []
            else:
                if current_type is None:
                    current_type = "Update"
                current_blocks.append(child)
                
        # Append the final block
        if current_type and current_blocks:
            add_update(updates, date_str, updated_str, link_url, current_type, current_blocks)
            
    cache_data = updates
    cache_time = now
    return updates

def add_update(updates, date_str, updated_str, link_url, update_type, blocks):
    # Join elements to form complete HTML
    html_content = "".join(str(c) for c in blocks).strip()
    soup = BeautifulSoup(html_content, 'html.parser')
    
    # Extract text content for searching & tweeting
    text_content = soup.get_text().strip()
    
    # If the text is empty, don't add
    if not text_content:
        return
        
    # Generate stable unique ID based on date, type and content
    content_hash = hashlib.sha256(f"{date_str}_{update_type}_{text_content}".encode('utf-8')).hexdigest()
    
    updates.append({
        "id": content_hash,
        "date": date_str,
        "updated": updated_str,
        "link": link_url,
        "type": update_type,
        "html": html_content,
        "text": text_content
    })

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/updates')
def get_updates():
    force_refresh = request.args.get('refresh', '').lower() == 'true'
    global cache_data
    if force_refresh:
        cache_data = None
    
    try:
        data = fetch_and_parse_feed()
        return jsonify({
            "success": True,
            "updates": data,
            "cached_at": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(cache_time))
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
