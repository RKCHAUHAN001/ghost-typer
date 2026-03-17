const vscode = require('vscode');

function activate(context) {
    let lastDeletedText = "";
    let lastSelectionText = "";
    let isTyping = false; // Prevent overlapping typing sessions

    // 1. Constantly track what is currently highlighted
    // This ensures we know what "is about to be deleted"
    vscode.window.onDidChangeTextEditorSelection((e) => {
        const selection = e.selections[0];
        if (selection && !selection.isEmpty) {
            lastSelectionText = e.textEditor.document.getText(selection);
        }
    });

    // 2. Capture the text when it is actually removed (Backspace/Delete/Cut)
    vscode.workspace.onDidChangeTextDocument((e) => {
        const change = e.contentChanges[0];
        if (!change) return;

        // If the change replaced a range of text with nothing (or just a newline)
        // it means a deletion (Backspace or Delete) happened on a selection.
        const isDeletion = change.rangeLength > 0 && change.text.length === 0;
        
        if (isDeletion) {
            lastDeletedText = lastSelectionText;
        }
    });

    // 3. The Ghost Typing Logic
    let disposable = vscode.commands.registerCommand('ghost-type.restore', async () => {
        const editor = vscode.window.activeTextEditor;
        
        if (!editor || !lastDeletedText || isTyping) return;

        isTyping = true;
        
        // Get typing speed from settings
        const config = vscode.workspace.getConfiguration('ghostType');
        const typingSpeed = config.get('typingSpeed') || 50;

        const textToType = lastDeletedText;

        for (let i = 0; i < textToType.length; i++) {
            const char = textToType[i];

            await editor.edit(editBuilder => {
                // Insert character at the current cursor position
                editBuilder.insert(editor.selection.active, char);
            }, { undoStopBefore: false, undoStopAfter: false });

            // Create a small delay to mimic human typing
            await new Promise(resolve => setTimeout(resolve, typingSpeed));
        }

        isTyping = false;
        // Clear the buffer after restoration so it doesn't double-type accidentally
        lastDeletedText = ""; 
    });

    context.subscriptions.push(disposable);
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};