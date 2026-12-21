# 📝 Notizblock

A simple note-taking web app that lets you create, edit, search, delete and restore notes. All notes are stored locally in your browser using localStorage. No account is required.

## 🌐 Live Demo

👉 **[notizblock.wilhelm-global.com](https://notizblock.wilhelm-global.com/)**

## 🚀 Features

- ➕ **Add notes** with a title and a text
- ✏️ **Edit notes**: load a note back into the input fields and save the changes
- 🗑️ **Trash bin**: delete notes, restore them or remove them permanently
- 🔍 **Search** notes by title and text
- 💾 **Persistent storage** in the browser (`localStorage`)
- 📄 **Legal pages**: legal notice (Impressum), privacy policy (Datenschutz) and a contact form

## 🛠️ Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript (no framework, no build step)

## 📁 Project Structure

```
Notizblock/
├── index.html          # Main page (notes)
├── script.js           # Notes logic (add, edit, delete, restore, search, storage)
├── style.css           # Main styles
├── pages/              # Impressum, Datenschutz, contact form
├── scripts/            # Page scripts and HTML includes
├── styles/             # Component and page styles
├── templates/          # Header and footer templates
└── assets/icons/       # Icons and images
```

## ⚙️ Run Locally

The header and footer are loaded with `fetch`, so the project has to be served over HTTP (opening `index.html` directly does not work).

```bash
git clone https://github.com/viktor-wilhelm/Notizblock.git
cd Notizblock
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## 🚢 Deployment

The app is automatically deployed to Cloudflare Workers via Workers Builds on every push to `main`.

## 📬 Contact

**Viktor Wilhelm**

- 📧 Email: [contact@wilhelm-global.com](mailto:contact@wilhelm-global.com)
- 🐙 GitHub: [viktor-wilhelm](https://github.com/viktor-wilhelm)
