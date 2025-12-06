# Gemini Deploy Agent

A powerful chat interface with Gemini AI that can handle files, stitch images, and deploy tasks.

## Features

- 🤖 **Gemini AI Agent** - Chat with Google's Gemini AI
- 💻 **Code Editor** - Monaco editor with syntax highlighting
- ▶️ **Code Execution** - Run JavaScript & HTML in browser
- 🎯 **AI Code Generation** - Ask Gemini to write code for you
- 📁 **File Handling** - Upload and extract ZIP files
- 🎨 **Image Stitching** - Combine images with custom gaps
- 🎨 **Color Manipulation** - Change colors on canvas
- 📊 **Presentation Support** - Handle PowerPoint files
- 💾 **Export Everything** - Save code and canvas work
- 🚀 **Ready for Netlify** - Deploy in seconds

## Quick Start

### 1. Get a Gemini API Key (FREE)
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click "Create API Key"
3. Copy your key

### 2. Deploy to Netlify

**Option A: One-Click Deploy**
1. Push this code to GitHub
2. Go to [Netlify](https://netlify.com)
3. Click "Add new site" → "Import an existing project"
4. Connect to your GitHub repo
5. Deploy!

**Option B: Netlify CLI**
```bash
npm install
npm run build
npx netlify deploy --prod
```

### 3. Local Development
```bash
npm install
npm run dev
```

## Usage

1. **Enter API Key** - Paste your Gemini API key when prompted
2. **Chat to Code** - Type "write a todo app" or "create a calculator"
3. **Run Code** - Click "▶️ Run Code" to execute JavaScript/HTML
4. **Upload Files** - Click "Upload Files" to add ZIPs, images, code files
5. **Stitch Images** - Upload multiple images and click "Stitch Images"
6. **Edit Canvas** - Select objects, change colors, add gaps
7. **Export Work** - Save code files and canvas as PNG

## Code Examples

Ask the agent natural language questions:
- "Write a todo list app in JavaScript"
- "Create an HTML landing page"
- "Generate a calculator with CSS styling"
- "Make a countdown timer"
- "Build a color picker"

The agent will generate the code, load it into the editor, and you can run it immediately!

## Commands

The agent understands natural language:
- "Stitch these images together"
- "Add 30px gaps between images"
- "Change the color to red"
- "Extract this zip file"
- "Show me what's in the presentation"

## Canvas Features

- **Stitch Images** - Combine multiple images horizontally
- **Add Gaps** - Customize spacing (default 20px)
- **Color Change** - Modify object colors
- **Export** - Download as PNG

## File Support

- ✅ Code files (.js, .html, .css, .py, .jsx, .tsx, .ts)
- ✅ ZIP files (.zip)
- ✅ Images (.jpg, .jpeg, .png, .gif)
- ✅ Presentations (.pptx, .ppt)

## Tech Stack

- React + Vite
- Google Gemini AI
- Fabric.js (canvas manipulation)
- JSZip (zip handling)
- Netlify (deployment)

## Cost

**FREE!** Uses Gemini's free tier:
- 60 requests per minute
- 1,500 requests per day
- No credit card required

## Troubleshooting

**API Key not working?**
- Make sure you got it from [Google AI Studio](https://makersuite.google.com/app/apikey)
- Check that you enabled the Generative AI API

**Images not stitching?**
- Upload at least 2 images first
- Click "Show Canvas" to see the editor

**Deployment failing?**
- Make sure `netlify.toml` is in the root directory
- Check that `dist` folder is created after `npm run build`

## Support

Built for quick deployment and ease of use. No server needed - everything runs in the browser!
