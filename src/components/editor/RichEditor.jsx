import { useEffect, useRef } from 'react'

const FONT_SIZES = ['1', '2', '3', '4', '5', '6', '7']
const FONT_SIZE_LABELS = { '1': '8pt', '2': '10pt', '3': '12pt', '4': '14pt', '5': '18pt', '6': '24pt', '7': '36pt' }

function ToolBtn({ title, onClick, active, children, disabled }) {
  return (
    <button
      type="button"
      className={`re-btn${active ? ' re-btn-active' : ''}`}
      title={title}
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

function Sep() { return <span className="re-sep" /> }

export default function RichEditor({ value, onChange, placeholder = 'Escribe el contenido del anuncio...' }) {
  const editorRef = useRef(null)
  const isComposing = useRef(false)

  // Set initial HTML only on mount
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = value || ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function exec(cmd, val = null) {
    editorRef.current?.focus()
    document.execCommand(cmd, false, val)
    if (onChange) onChange(editorRef.current?.innerHTML || '')
  }

  function execBlock(tag) {
    editorRef.current?.focus()
    document.execCommand('formatBlock', false, `<${tag}>`)
    if (onChange) onChange(editorRef.current?.innerHTML || '')
  }

  function handleInput() {
    if (!isComposing.current && onChange) onChange(editorRef.current?.innerHTML || '')
  }

  function insertLink() {
    const url = window.prompt('URL del enlace:', 'https://')
    if (url) exec('createLink', url)
  }

  function insertImage() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.multiple = true
    input.onchange = () => {
      Array.from(input.files || []).forEach((file) => {
        const reader = new FileReader()
        reader.onload = (e) => {
          editorRef.current?.focus()
          document.execCommand('insertImage', false, e.target.result)
          if (onChange) onChange(editorRef.current?.innerHTML || '')
        }
        reader.readAsDataURL(file)
      })
    }
    input.click()
  }

  function setForeColor(e) { exec('foreColor', e.target.value) }
  function setHilite(e) { exec('hiliteColor', e.target.value) }
  function setFontSize(e) { if (e.target.value) exec('fontSize', e.target.value) }

  return (
    <div className="re-root">
      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <div className="re-toolbar">
        {/* History */}
        <ToolBtn title="Deshacer (Ctrl+Z)" onClick={() => exec('undo')}>↩</ToolBtn>
        <ToolBtn title="Rehacer (Ctrl+Y)" onClick={() => exec('redo')}>↪</ToolBtn>
        <Sep />

        {/* Inline style */}
        <ToolBtn title="Negrita (Ctrl+B)" onClick={() => exec('bold')}><strong>B</strong></ToolBtn>
        <ToolBtn title="Cursiva (Ctrl+I)" onClick={() => exec('italic')}><em>I</em></ToolBtn>
        <ToolBtn title="Subrayado (Ctrl+U)" onClick={() => exec('underline')}><u>U</u></ToolBtn>
        <ToolBtn title="Tachado" onClick={() => exec('strikeThrough')}><s>S</s></ToolBtn>
        <Sep />

        {/* Block format */}
        <ToolBtn title="Párrafo" onClick={() => execBlock('p')}>¶</ToolBtn>
        <ToolBtn title="Título H1" onClick={() => execBlock('h1')}><strong>H1</strong></ToolBtn>
        <ToolBtn title="Título H2" onClick={() => execBlock('h2')}><strong>H2</strong></ToolBtn>
        <ToolBtn title="Título H3" onClick={() => execBlock('h3')}><strong>H3</strong></ToolBtn>
        <Sep />

        {/* Lists */}
        <ToolBtn title="Lista desordenada" onClick={() => exec('insertUnorderedList')}>• —</ToolBtn>
        <ToolBtn title="Lista ordenada" onClick={() => exec('insertOrderedList')}>1. —</ToolBtn>
        <Sep />

        {/* Alignment */}
        <ToolBtn title="Alinear izquierda" onClick={() => exec('justifyLeft')}>⬅</ToolBtn>
        <ToolBtn title="Centrar" onClick={() => exec('justifyCenter')}>↔</ToolBtn>
        <ToolBtn title="Alinear derecha" onClick={() => exec('justifyRight')}>➡</ToolBtn>
        <ToolBtn title="Justificar" onClick={() => exec('justifyFull')}>☰</ToolBtn>
        <Sep />

        {/* Indent */}
        <ToolBtn title="Aumentar sangría" onClick={() => exec('indent')}>→|</ToolBtn>
        <ToolBtn title="Reducir sangría" onClick={() => exec('outdent')}>|←</ToolBtn>
        <Sep />

        {/* Link & image */}
        <ToolBtn title="Insertar enlace" onClick={insertLink}>🔗</ToolBtn>
        <ToolBtn title="Insertar imagen(es)" onClick={insertImage}>🖼</ToolBtn>
        <Sep />

        {/* Colors */}
        <label className="re-color-wrap" title="Color de texto">
          <span className="re-color-icon">A</span>
          <input type="color" defaultValue="#000000" onChange={setForeColor} className="re-color-input" />
        </label>
        <label className="re-color-wrap" title="Color de fondo">
          <span className="re-color-icon" style={{ background: '#ffff00' }}>▐</span>
          <input type="color" defaultValue="#ffff00" onChange={setHilite} className="re-color-input" />
        </label>
        <Sep />

        {/* Font size */}
        <select className="re-select" onChange={setFontSize} defaultValue="" title="Tamaño de fuente">
          <option value="" disabled>Tamaño</option>
          {FONT_SIZES.map((s) => (
            <option key={s} value={s}>{FONT_SIZE_LABELS[s]}</option>
          ))}
        </select>
        <Sep />

        {/* Remove format */}
        <ToolBtn title="Limpiar formato" onClick={() => exec('removeFormat')}>✕ fmt</ToolBtn>

        {/* HR */}
        <ToolBtn title="Línea horizontal" onClick={() => exec('insertHorizontalRule')}>—</ToolBtn>
      </div>

      {/* ── Editable area ──────────────────────────────────────────────── */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        className="re-content"
        data-placeholder={placeholder}
        onInput={handleInput}
        onCompositionStart={() => { isComposing.current = true }}
        onCompositionEnd={() => { isComposing.current = false; handleInput() }}
        onPaste={(e) => {
          // Let native paste then fire onChange
          requestAnimationFrame(() => {
            if (onChange) onChange(editorRef.current?.innerHTML || '')
          })
        }}
      />
    </div>
  )
}
