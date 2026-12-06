import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';

function ToolButton({ label, title, active, onClick, disabled }) {
  return (
    <button type="button" className={`tool ${active ? 'active' : ''}`} title={title} aria-label={title}
      aria-pressed={active} onClick={onClick} disabled={disabled}>{label}</button>
  );
}

// Rich text editor (TipTap). Gives back HTML through onChange.
export default function RichEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }), // the post title is the only H1
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder: 'Start writing your post...' }),
    ],
    content: value,
    onUpdate: ({ editor: ed }) => onChange(ed.getHTML()),
  });

  if (!editor) return null;

  function setLink() {
    const previous = editor.getAttributes('link').href || '';
    const url = window.prompt('Link address (leave empty to remove the link):', previous);
    if (url === null) return;
    if (url.trim() === '') editor.chain().focus().extendMarkRange('link').unsetLink().run();
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  }

  const c = () => editor.chain().focus();
  return (
    <div className="editor">
      <div className="toolbar" role="toolbar" aria-label="Text formatting">
        <ToolButton label="B" title="Bold" active={editor.isActive('bold')} onClick={() => c().toggleBold().run()} />
        <ToolButton label="I" title="Italic" active={editor.isActive('italic')} onClick={() => c().toggleItalic().run()} />
        <ToolButton label="S" title="Strikethrough" active={editor.isActive('strike')} onClick={() => c().toggleStrike().run()} />
        <span className="sep" />
        <ToolButton label="H2" title="Heading" active={editor.isActive('heading', { level: 2 })} onClick={() => c().toggleHeading({ level: 2 }).run()} />
        <ToolButton label="H3" title="Subheading" active={editor.isActive('heading', { level: 3 })} onClick={() => c().toggleHeading({ level: 3 }).run()} />
        <span className="sep" />
        <ToolButton label="• List" title="Bullet list" active={editor.isActive('bulletList')} onClick={() => c().toggleBulletList().run()} />
        <ToolButton label="1. List" title="Numbered list" active={editor.isActive('orderedList')} onClick={() => c().toggleOrderedList().run()} />
        <ToolButton label="Quote" title="Quote" active={editor.isActive('blockquote')} onClick={() => c().toggleBlockquote().run()} />
        <ToolButton label="Code" title="Code block" active={editor.isActive('codeBlock')} onClick={() => c().toggleCodeBlock().run()} />
        <ToolButton label="Link" title="Add or edit link" active={editor.isActive('link')} onClick={setLink} />
        <span className="sep" />
        <ToolButton label="Undo" title="Undo" onClick={() => c().undo().run()} disabled={!editor.can().undo()} />
        <ToolButton label="Redo" title="Redo" onClick={() => c().redo().run()} disabled={!editor.can().redo()} />
      </div>
      <EditorContent editor={editor} className="prose editor-area" />
    </div>
  );
}
