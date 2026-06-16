# BigQuery Release Notes Tracker & Publisher

A premium, interactive web application and dashboard designed to fetch, aggregate, filter, and share Google Cloud BigQuery release notes. 

The application is built with a lightweight Python/Flask backend and a highly responsive, modern vanilla CSS/JS frontend.

---

## 🚀 Features

- **Automated Feed Aggregator**: Connects to the official Google Cloud BigQuery RSS/Atom XML feed and parses it.
- **Smart Parsing & Normalization**: Breaks down daily, multi-topic entries into individual, clean, and categorized release note updates.
- **Interactive UI/UX**: Designed with a sleek dark mode, glow effects, responsive card elements, and skeleton loading animations.
- **Keyword Search & Category Filtering**: Real-time client-side search and filtering across categories:
  - ✨ Features
  - ⚠️ Issues
  - 🗑️ Deprecations
  - 🔄 Changed
- **Social Composer (X / Twitter)**: 
  - Generates custom, template-based draft posts for Twitter/X.
  - Automatically handles Twitter's 280-character validation rule, factoring in the 23-character limit for short URLs (`t.co`).
  - Supports toggling hashtags (`#BigQuery #GoogleCloud`) and deep links.
- **One-Click Content Copying**: Quickly copy the raw text content of individual release notes with a "Copy Text" button.
- **CSV Data Export**: Export the currently filtered and sorted release notes directly into a CSV file for analysis or storage.
- **Light/Dark Mode Toggle**: Switch between the default modern dark mode and a high-contrast light mode. Preferences are saved locally in the browser.
- **Server Caching**: Minimizes upstream requests to Google Cloud feeds by caching parsed results in memory for 10 minutes.
- **Quick Links**: One-click copying of deep links to specific official release notes.

---

## 🛠️ Tech Stack

- **Backend**: Python 3, Flask, BeautifulSoup4, urllib, xml.etree
- **Frontend**: HTML5, Vanilla CSS (Custom properties, grid, flexbox, background glows), Vanilla JavaScript (ES6+, Async/Await)
- **Icons**: FontAwesome 6 (CDN)
- **Fonts**: Google Fonts (Outfit)

---

## 📂 Project Structure

```text
bq-releases-notes/
├── app.py                  # Flask backend (RSS fetcher, HTML parser, API routes)
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Main front-end layout template
└── static/
    ├── css/
    │   └── styles.css      # Custom stylesheet (dark mode, glassmorphism, glows)
    └── js/
        └── app.js          # Front-end state manager, filters, modal, API integrations
```

---

## ⚙️ Setup and Installation

### Prerequisites

Make sure you have Python 3 installed on your system.

### 1. Clone or Open the Directory
Navigate to the project directory:
```bash
cd bq-releases-notes
```

### 2. Set Up a Virtual Environment
Create and activate a Python virtual environment:
```bash
# Create
python3 -m venv venv

# Activate (macOS/Linux)
source venv/bin/activate

# Activate (Windows)
venv\Scripts\activate
```

### 3. Install Dependencies
Install the required packages from `requirements.txt`:
```bash
pip install -r requirements.txt
```

### 4. Run the Application
Start the Flask development server:
```bash
python app.py
```
The server will run on `http://127.0.0.1:5001`.

---

## 🔌 API Documentation

### Get All Release Notes
Returns the list of parsed, categorized release notes.

* **Endpoint**: `/api/updates`
* **Method**: `GET`
* **Query Parameters**:
  - `refresh=true` (Optional): Forces the server to clear cache and re-fetch the feed from Google.
* **Response Format**: `application/json`

#### Example Response
```json
{
  "success": true,
  "cached_at": "2026-06-16 15:00:15",
  "updates": [
    {
      "id": "2bc8f89e1a8a25c60c...",
      "date": "June 15, 2026",
      "updated": "2026-06-15T18:00:00Z",
      "link": "https://cloud.google.com/bigquery/docs/release-notes#June_15_2026",
      "type": "Feature",
      "html": "<p>BigQuery now supports new SQL syntax...</p>",
      "text": "BigQuery now supports new SQL syntax..."
    }
  ]
}
```

---

## 🔄 How the Data Flows

1. **Client Request**: The browser requests the page layout from `/` and subsequently calls `/api/updates` via JavaScript.
2. **Feed Fetching**: Flask checks if a valid in-memory cache exists. If not, it requests the BigQuery Atom Feed XML.
3. **BeautifulSoup Processing**: `app.py` parses XML, locates each day's `<content>`, and segments them using heading markers (`<h3>`). It constructs a stable `id` using an SHA-256 hash.
4. **JSON Transmission**: The parsed updates are returned to the client and stored in the local `state`.
5. **Interactive Filtering**: Client-side JavaScript manages sorting, keyword filters, and category toggling without making additional requests to the server unless requested by a force refresh.
6. **Intent dispatch**: When composing a post, it opens a Twitter/X Web Intent link with pre-validated content in a new tab.
