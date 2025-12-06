import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import JSZip from 'jszip';
import { fabric } from 'fabric';
import Editor from '@monaco-editor/react';

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [isLoading, setIsLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [showCanvas, setShowCanvas] = useState(false);
  const [showCodeEditor, setShowCodeEditor] = useState(true);
  const [code, setCode] = useState('// Ask me to write code, or write your own!\nconsole.log("Hello from Gemini Deploy Agent!");');
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [codeOutput, setCodeOutput] = useState('');
  const canvasRef = useRef(null);
  const fabricCanvasRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const iframeRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (showCanvas && canvasRef.current && !fabricCanvasRef.current) {
      fabricCanvasRef.current = new fabric.Canvas(canvasRef.current, {
        width: 800,
        height: 600,
        backgroundColor: '#ffffff'
      });
    }
  }, [showCanvas]);

  const handleApiKeySubmit = () => {
    localStorage.setItem('gemini_api_key', apiKey);
    addMessage('system', '✅ API Key saved! Ready to code, deploy, and execute.');
  };

  const addMessage = (role, content, data = null) => {
    setMessages(prev => [...prev, { role, content, data, timestamp: new Date() }]);
  };

  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    setFiles(prev => [...prev, ...uploadedFiles]);
    
    for (const file of uploadedFiles) {
      if (file.name.endsWith('.zip')) {
        await handleZipFile(file);
      } else if (file.type.startsWith('image/')) {
        await handleImageFile(file);
      } else if (file.name.endsWith('.pptx') || file.name.endsWith('.ppt')) {
        addMessage('system', `📊 Presentation uploaded: ${file.name}`);
      } else if (file.name.match(/\.(js|html|css|py|jsx|tsx|ts)$/)) {
        await handleCodeFile(file);
      }
    }
  };

  const handleCodeFile = async (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      setCode(content);
      const ext = file.name.split('.').pop();
      const langMap = { 
        'js': 'javascript', 
        'jsx': 'javascript',
        'html': 'html', 
        'css': 'css', 
        'py': 'python',
        'ts': 'typescript',
        'tsx': 'typescript'
      };
      setCodeLanguage(langMap[ext] || 'javascript');
      setShowCodeEditor(true);
      addMessage('system', `💾 Code loaded: ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleZipFile = async (file) => {
    try {
      const zip = new JSZip();
      const contents = await zip.loadAsync(file);
      const fileList = Object.keys(contents.files);
      addMessage('system', `📦 Zip extracted: ${file.name}\nContains ${fileList.length} files:\n${fileList.slice(0, 10).join('\n')}${fileList.length > 10 ? '\n...' : ''}`);
    } catch (error) {
      addMessage('system', `❌ Error extracting zip: ${error.message}`);
    }
  };

  const handleImageFile = async (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      addMessage('system', `🖼️ Image uploaded: ${file.name}`, { type: 'image', url: e.target.result });
      setShowCanvas(true);
      
      if (fabricCanvasRef.current) {
        fabric.Image.fromURL(e.target.result, (img) => {
          img.scaleToWidth(400);
          fabricCanvasRef.current.add(img);
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const stitchImages = () => {
    if (!fabricCanvasRef.current) return;
    
    const objects = fabricCanvasRef.current.getObjects();
    if (objects.length < 2) {
      addMessage('system', '⚠️ Need at least 2 images to stitch.');
      return;
    }

    let xOffset = 0;
    const gap = 20;
    
    objects.forEach((obj) => {
      obj.set({
        left: xOffset,
        top: 50
      });
      xOffset += obj.getScaledWidth() + gap;
    });
    
    fabricCanvasRef.current.renderAll();
    addMessage('system', `✅ Stitched ${objects.length} images with ${gap}px gaps`);
  };

  const changeColor = (color) => {
    if (!fabricCanvasRef.current) return;
    
    const active = fabricCanvasRef.current.getActiveObject();
    if (active) {
      active.set('fill', color);
      fabricCanvasRef.current.renderAll();
      addMessage('system', `🎨 Color changed to ${color}`);
    } else {
      addMessage('system', '⚠️ Select an object on canvas first');
    }
  };

  const addGap = (gapSize) => {
    if (!fabricCanvasRef.current) return;
    
    const objects = fabricCanvasRef.current.getObjects();
    let xOffset = 0;
    
    objects.forEach((obj) => {
      obj.set({ left: xOffset });
      xOffset += obj.getScaledWidth() + gapSize;
    });
    
    fabricCanvasRef.current.renderAll();
    addMessage('system', `↔️ Added ${gapSize}px gaps between objects`);
  };

  const exportCanvas = () => {
    if (!fabricCanvasRef.current) return;
    
    const dataURL = fabricCanvasRef.current.toDataURL({
      format: 'png',
      quality: 1
    });
    
    const link = document.createElement('a');
    link.download = 'stitched-output.png';
    link.href = dataURL;
    link.click();
    
    addMessage('system', '💾 Canvas exported as PNG');
  };

  const runCode = () => {
    setCodeOutput('');
    
    if (codeLanguage === 'javascript') {
      try {
        const originalLog = console.log;
        const logs = [];
        console.log = (...args) => {
          logs.push(args.map(arg => typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)).join(' '));
          originalLog(...args);
        };

        const result = eval(code);
        console.log = originalLog;
        
        const output = logs.join('\n') + (result !== undefined ? '\n→ ' + result : '');
        setCodeOutput(output || '✅ Code executed (no output)');
        addMessage('system', `▶️ JavaScript executed:\n${output || 'No output'}`);
      } catch (error) {
        setCodeOutput(`❌ Error: ${error.message}`);
        addMessage('system', `❌ JavaScript error: ${error.message}`);
      }
    } else if (codeLanguage === 'html') {
      try {
        if (iframeRef.current) {
          const iframe = iframeRef.current;
          iframe.srcdoc = code;
          setCodeOutput('✅ HTML rendered in preview below');
          addMessage('system', '✅ HTML rendered successfully');
        }
      } catch (error) {
        setCodeOutput(`❌ Error: ${error.message}`);
        addMessage('system', `❌ HTML error: ${error.message}`);
      }
    } else if (codeLanguage === 'python') {
      setCodeOutput('⚠️ Python execution requires backend. Code ready for deployment.');
      addMessage('system', '⚠️ Python needs server runtime. Try Pyodide for browser execution.');
    } else {
      setCodeOutput(`⚠️ ${codeLanguage} execution not implemented yet`);
    }
  };

  const generateCode = async (prompt) => {
    if (!apiKey) {
      addMessage('system', '⚠️ Please enter your API key first');
      return;
    }

    setIsLoading(true);
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

      const fullPrompt = `Generate ${codeLanguage} code for: ${prompt}\n\nProvide ONLY the code, no explanations or markdown backticks. Make it complete and runnable.`;
      
      const result = await model.generateContent(fullPrompt);
      const response = await result.response;
      let generatedCode = response.text();
      
      generatedCode = generatedCode.replace(/```\w*\n?/g, '').replace(/```$/g, '').trim();
      
      setCode(generatedCode);
      setShowCodeEditor(true);
      addMessage('assistant', `💻 Generated ${codeLanguage} code for: ${prompt}`);
      addMessage('system', '✅ Code ready! Click "▶️ Run Code" to execute.');
    } catch (error) {
      addMessage('system', `❌ Error generating code: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !apiKey) return;

    const userMessage = input;
    setInput('');
    addMessage('user', userMessage);
    setIsLoading(true);

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

      const context = `You are a helpful AI deployment agent. You can:
- Write and execute JavaScript, HTML, CSS code
- Generate code in multiple languages
- Process ZIP files
- Stitch images with custom gaps
- Manipulate colors and canvas
- Handle presentations
- Deploy and run code

Current editor language: ${codeLanguage}
Files available: ${files.map(f => f.name).join(', ') || 'none'}

When user asks you to write/create/generate code, I will automatically generate and load it into the editor.

User: ${userMessage}`;

      const result = await model.generateContent(context);
      const response = await result.response;
      const text = response.text();

      addMessage('assistant', text);

      const lowerText = text.toLowerCase();
      const lowerInput = userMessage.toLowerCase();
      
      if (lowerText.includes('stitch') || lowerInput.includes('stitch')) {
        stitchImages();
      }
      if (lowerText.includes('gap') || lowerInput.includes('gap')) {
        const gapMatch = (text + userMessage).match(/(\d+)\s*px/);
        if (gapMatch) {
          addGap(parseInt(gapMatch[1]));
        }
      }
      
      if (lowerInput.includes('write') || lowerInput.includes('create') || 
          lowerInput.includes('generate') || lowerInput.includes('code for') ||
          lowerInput.includes('make a')) {
        await generateCode(userMessage);
      }

    } catch (error) {
      addMessage('system', `❌ Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadCode = () => {
    const ext = { 
      javascript: 'js', 
      html: 'html', 
      css: 'css', 
      python: 'py',
      typescript: 'ts'
    }[codeLanguage] || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `generated-code.${ext}`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    addMessage('system', `💾 Code downloaded as generated-code.${ext}`);
  };

  if (!apiKey) {
    return (
      <div style={styles.container}>
        <div style={styles.setupCard}>
          <h1 style={styles.title}>🚀 Gemini Deploy Agent</h1>
          <p style={styles.subtitle}>AI-Powered Code Generation & Execution</p>
          <div style={styles.features}>
            <div>✅ Write & run JavaScript/HTML/CSS</div>
            <div>✅ AI code generation</div>
            <div>✅ Image stitching & editing</div>
            <div>✅ File processing & deployment</div>
          </div>
          <p style={styles.instructions}>
            Get your <strong>FREE</strong> API key: <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>
          </p>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste Gemini API Key"
            style={styles.input}
            onKeyPress={(e) => e.key === 'Enter' && handleApiKeySubmit()}
          />
          <button onClick={handleApiKeySubmit} style={styles.button}>
            🚀 Start Building
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.headerTitle}>🚀 Gemini Deploy Agent</h1>
        <div style={styles.toggleButtons}>
          <button onClick={() => setShowCodeEditor(!showCodeEditor)} style={styles.toggleButton}>
            {showCodeEditor ? '🔽' : '▶️'} Code
          </button>
          <button onClick={() => setShowCanvas(!showCanvas)} style={styles.toggleButton}>
            {showCanvas ? '🔽' : '▶️'} Canvas
          </button>
        </div>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.chatPanel}>
          <div style={styles.messagesContainer}>
            {messages.map((msg, idx) => (
              <div key={idx} style={{
                ...styles.message,
                ...(msg.role === 'user' ? styles.userMessage : 
                    msg.role === 'system' ? styles.systemMessage : 
                    styles.assistantMessage)
              }}>
                <strong style={styles.messageRole}>
                  {msg.role === 'user' ? '👤 You' : msg.role === 'system' ? '⚙️ System' : '🤖 Agent'}
                </strong>
                <div style={styles.messageContent}>{msg.content}</div>
                {msg.data?.type === 'image' && (
                  <img src={msg.data.url} alt="uploaded" style={styles.messageImage} />
                )}
              </div>
            ))}
            {isLoading && (
              <div style={{...styles.message, ...styles.systemMessage}}>
                <strong>⚙️ System:</strong>
                <div style={styles.messageContent}>Agent is thinking...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div style={styles.controls}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              style={{ display: 'none' }}
              accept=".zip,.jpg,.jpeg,.png,.gif,.pptx,.ppt,.js,.html,.css,.py,.jsx,.tsx,.ts"
            />
            <button onClick={() => fileInputRef.current?.click()} style={styles.fileButton}>
              📁 Files
            </button>
            <button onClick={runCode} style={styles.runButton}>
              ▶️ Run
            </button>
            <button onClick={stitchImages} style={styles.actionButton}>
              🔗 Stitch
            </button>
            <button onClick={() => addGap(20)} style={styles.actionButton}>
              ↔️ Gap
            </button>
            <button onClick={downloadCode} style={styles.actionButton}>
              💾 Save
            </button>
          </div>

          <div style={styles.inputContainer}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && !isLoading && sendMessage()}
              placeholder="Write a todo app... Stitch these images... Create a landing page..."
              style={styles.chatInput}
              disabled={isLoading}
            />
            <button onClick={sendMessage} disabled={isLoading} style={styles.sendButton}>
              {isLoading ? '⏳' : '🚀'}
            </button>
          </div>
        </div>

        {showCodeEditor && (
          <div style={styles.codePanel}>
            <div style={styles.codePanelHeader}>
              <h3 style={styles.panelTitle}>💻 Code Editor</h3>
              <select 
                value={codeLanguage} 
                onChange={(e) => setCodeLanguage(e.target.value)}
                style={styles.languageSelect}
              >
                <option value="javascript">JavaScript</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
                <option value="python">Python</option>
                <option value="typescript">TypeScript</option>
              </select>
            </div>
            <Editor
              height="400px"
              language={codeLanguage}
              value={code}
              onChange={(value) => setCode(value || '')}
              theme="vs-dark"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                lineNumbers: 'on',
                scrollBeyondLastLine: false
              }}
            />
            <div style={styles.outputContainer}>
              <strong>📤 Output:</strong>
              <pre style={styles.output}>{codeOutput || 'Click "▶️ Run" to execute code'}</pre>
            </div>
            {codeLanguage === 'html' && (
              <div style={styles.previewContainer}>
                <strong>🌐 Live Preview:</strong>
                <iframe ref={iframeRef} style={styles.iframe} title="HTML Preview" />
              </div>
            )}
          </div>
        )}

        {showCanvas && (
          <div style={styles.canvasPanel}>
            <h3 style={styles.panelTitle}>🎨 Canvas Editor</h3>
            <canvas ref={canvasRef} style={styles.canvas} />
            <div style={styles.colorPicker}>
              <button onClick={() => changeColor('#ff0000')} style={{...styles.colorButton, background: '#ff0000'}}>Red</button>
              <button onClick={() => changeColor('#00ff00')} style={{...styles.colorButton, background: '#00ff00'}}>Green</button>
              <button onClick={() => changeColor('#0000ff')} style={{...styles.colorButton, background: '#0000ff'}}>Blue</button>
              <button onClick={() => changeColor('#ffff00')} style={{...styles.colorButton, background: '#ffff00'}}>Yellow</button>
              <button onClick={exportCanvas} style={styles.exportButton}>💾 Export PNG</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    padding: '20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  setupCard: {
    maxWidth: '500px',
    margin: '80px auto',
    background: 'white',
    borderRadius: '16px',
    padding: '40px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  },
  title: {
    fontSize: '36px',
    marginBottom: '10px',
    color: '#333',
    textAlign: 'center'
  },
  subtitle: {
    fontSize: '18px',
    color: '#666',
    marginBottom: '25px',
    textAlign: 'center'
  },
  features: {
    background: '#f5f5f5',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
    fontSize: '14px',
    lineHeight: '2'
  },
  instructions: {
    fontSize: '14px',
    color: '#888',
    marginBottom: '20px',
    textAlign: 'center'
  },
  input: {
    width: '100%',
    padding: '14px',
    fontSize: '16px',
    border: '2px solid #ddd',
    borderRadius: '8px',
    marginBottom: '15px',
    boxSizing: 'border-box'
  },
  button: {
    width: '100%',
    padding: '14px',
    fontSize: '18px',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'background 0.2s'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px'
  },
  headerTitle: {
    color: 'white',
    fontSize: '28px',
    margin: 0
  },
  toggleButtons: {
    display: 'flex',
    gap: '10px'
  },
  toggleButton: {
    padding: '10px 20px',
    background: 'rgba(255,255,255,0.2)',
    color: 'white',
    border: '2px solid white',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '14px'
  },
  mainContent: {
    display: 'flex',
    gap: '20px',
    height: 'calc(100vh - 120px)'
  },
  chatPanel: {
    flex: 1,
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    minWidth: '350px'
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    marginBottom: '20px',
    padding: '10px'
  },
  message: {
    marginBottom: '15px',
    padding: '14px',
    borderRadius: '8px',
    lineHeight: '1.6'
  },
  messageRole: {
    display: 'block',
    marginBottom: '6px',
    fontSize: '13px'
  },
  userMessage: {
    background: '#e3f2fd',
    marginLeft: '15%',
    borderLeft: '4px solid #2196f3'
  },
  assistantMessage: {
    background: '#f5f5f5',
    marginRight: '15%',
    borderLeft: '4px solid #667eea'
  },
  systemMessage: {
    background: '#fff3cd',
    fontStyle: 'italic',
    fontSize: '13px',
    borderLeft: '4px solid #ffc107'
  },
  messageContent: {
    marginTop: '5px',
    whiteSpace: 'pre-wrap',
    fontSize: '14px'
  },
  messageImage: {
    maxWidth: '300px',
    marginTop: '10px',
    borderRadius: '8px',
    border: '2px solid #ddd'
  },
  controls: {
    display: 'flex',
    gap: '8px',
    marginBottom: '15px',
    flexWrap: 'wrap'
  },
  fileButton: {
    padding: '10px 16px',
    background: '#4caf50',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  actionButton: {
    padding: '10px 16px',
    background: '#2196f3',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  runButton: {
    padding: '10px 16px',
    background: '#ff9800',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold'
  },
  inputContainer: {
    display: 'flex',
    gap: '10px'
  },
  chatInput: {
    flex: 1,
    padding: '12px',
    fontSize: '15px',
    border: '2px solid #ddd',
    borderRadius: '8px'
  },
  sendButton: {
    padding: '12px 24px',
    background: '#667eea',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '20px',
    fontWeight: 'bold',
    minWidth: '60px'
  },
  codePanel: {
    width: '650px',
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    display: 'flex',
    flexDirection: 'column'
  },
  codePanelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '15px'
  },
  panelTitle: {
    margin: 0,
    color: '#333',
    fontSize: '18px'
  },
  languageSelect: {
    padding: '8px 12px',
    borderRadius: '6px',
    border: '2px solid #ddd',
    fontSize: '14px',
    cursor: 'pointer',
    fontWeight: 'bold'
  },
  outputContainer: {
    marginTop: '15px'
  },
  output: {
    background: '#1e1e1e',
    color: '#d4d4d4',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '10px',
    minHeight: '80px',
    maxHeight: '180px',
    overflowY: 'auto',
    fontSize: '13px',
    fontFamily: 'Consolas, Monaco, "Courier New", monospace',
    lineHeight: '1.5'
  },
  previewContainer: {
    marginTop: '15px'
  },
  iframe: {
    width: '100%',
    height: '350px',
    border: '2px solid #ddd',
    borderRadius: '8px',
    marginTop: '10px',
    background: 'white'
  },
  canvasPanel: {
    width: '850px',
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  },
  canvas: {
    border: '2px solid #ddd',
    borderRadius: '8px',
    marginBottom: '15px'
  },
  colorPicker: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap'
  },
  colorButton: {
    width: '70px',
    height: '45px',
    border: '2px solid #ddd',
    borderRadius: '6px',
    cursor: 'pointer',
    color: 'white',
    fontWeight: 'bold',
    fontSize: '12px',
    textShadow: '1px 1px 2px rgba(0,0,0,0.5)'
  },
  exportButton: {
    padding: '10px 20px',
    background: '#4caf50',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '13px'
  }
};
