import { useEffect, useRef, useState } from 'react';

interface TerminalLine {
  type: 'cmd' | 'out' | 'err' | 'accent';
  text: string;
}

export const IT_MANAGER_PIN = '2512';
export const MAHANAMA_PIN = '1226';

// Virtual filesystem for the medium-difficulty CTF challenges
const CIPHER_B64 = btoa('IT_MANAGER_PIN=32353132');
const MAHANAMA_B64 = btoa('MR_MAHANAMA_PIN=31323236');

interface VfsDir {
  type: 'dir';
  children: Record<string, VfsNode>;
}
interface VfsFile {
  type: 'file';
  content: string;
}
type VfsNode = VfsDir | VfsFile;

const VFS: VfsDir = {
  type: 'dir',
  children: {
    home: {
      type: 'dir',
      children: {
        'cpc-it': {
          type: 'dir',
          children: {
            'README.txt': {
              type: 'file',
              content: [
                '=== CPC IT SECURITY NOTICE (DEC 2026) ===',
                'Both the IT Manager Office and Mr. Mahanama Office door PINs',
                'were rotated for the holiday season.',
                '',
                'Hint: Check the audit logs in logs/access.log to see where',
                'the keypad backup script archived the encrypted PIN files.',
              ].join('\n'),
            },
            'holiday_party.txt': {
              type: 'file',
              content: [
                'CPC IT Christmas Party Checklist:',
                ' - Decorate Main Office & IT Hardware Side  [DONE]',
                ' - Hang 26 Team Stickers on the tree        [DONE]',
                ' - Test Ceiling Projector & HDMI cable      [DONE]',
                ' - Unlock IT Manager Office with new PIN    [PENDING]',
                ' - Unlock Mr. Mahanama Office with new PIN  [PENDING]',
              ].join('\n'),
            },
            logs: {
              type: 'dir',
              children: {
                'access.log': {
                  type: 'file',
                  content: [
                    '[2026-12-19 08:42:11] INFO  door-ctrl: Main Office Door 2 online',
                    '[2026-12-19 09:05:33] INFO  door-ctrl: IT Hardware Side Door 4 online',
                    '[2026-12-19 09:18:04] WARN  keypad-sync: IT Manager Office PIN rotated',
                    '[2026-12-19 09:18:05] INFO  keypad-sync: Encrypted backup written to /home/cpc-it/.vault/cipher.txt',
                    '[2026-12-19 09:18:05] INFO  keypad-sync: Operator note saved to /home/cpc-it/.vault/.keypad_hint',
                    '[2026-12-19 09:24:18] WARN  keypad-sync: Mr. Mahanama Office PIN rotated',
                    '[2026-12-19 09:24:19] INFO  keypad-sync: Encrypted backup written to /home/cpc-it/.mahanama/cipher.txt',
                    '[2026-12-19 10:12:49] INFO  auth: 0 failed attempts on corridor keypads',
                  ].join('\n'),
                },
                'printer.log': {
                  type: 'file',
                  content: '[2026-12-19 09:30:00] INFO  printer-01: Paper tray ready (A4)',
                },
              },
            },
            docs: {
              type: 'dir',
              children: {
                'tools.txt': {
                  type: 'file',
                  content: [
                    'Installed CTF Utility Commands:',
                    '  ls / ls -a        List files (use -a to show hidden .dotfiles)',
                    '  cd <dir>          Change directory (cd .. to go up)',
                    '  cat <file>        Read a file',
                    '  find <keyword>    Search files by name',
                    '  grep <word> <f>   Search text inside a file',
                    '  base64 -d <arg>   Decode Base64 from a file or string',
                    '  xxd -r -p <hex>   Decode hex string to ASCII text',
                    '  hint              Show a subtle CTF nudge',
                  ].join('\n'),
                },
              },
            },
            '.vault': {
              type: 'dir',
              children: {
                '.keypad_hint': {
                  type: 'file',
                  content: [
                    '=== IT MANAGER KEYPAD RECOVERY ===',
                    'The encrypted 4-digit door PIN is stored in:',
                    '  /home/cpc-it/.vault/cipher.txt',
                    '',
                    'Inspect the file and decode it to recover the PIN.',
                  ].join('\n'),
                },
                'cipher.txt': {
                  type: 'file',
                  content: CIPHER_B64,
                },
              },
            },
            '.mahanama': {
              type: 'dir',
              children: {
                '.note': {
                  type: 'file',
                  content: [
                    '=== MR. MAHANAMA OFFICE KEYPAD ===',
                    'Encrypted PIN backup is located at:',
                    '  /home/cpc-it/.mahanama/cipher.txt',
                  ].join('\n'),
                },
                'cipher.txt': {
                  type: 'file',
                  content: MAHANAMA_B64,
                },
              },
            },
          },
        },
      },
    },
  },
};

function resolvePath(cwd: string, target: string): string {
  const raw = target.startsWith('/') ? target : `${cwd}/${target}`;
  const parts = raw.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const p of parts) {
    if (p === '.') continue;
    if (p === '..') {
      stack.pop();
    } else {
      stack.push(p);
    }
  }
  return '/' + stack.join('/');
}

function getNode(absPath: string): VfsNode | null {
  const parts = absPath.split('/').filter(Boolean);
  let cur: VfsNode = VFS;
  for (const p of parts) {
    if (cur.type !== 'dir') return null;
    const next: VfsNode | undefined = cur.children[p];
    if (!next) return null;
    cur = next;
  }
  return cur;
}

function findAllPaths(node: VfsNode, basePath: string, results: string[]) {
  if (node.type === 'file') {
    results.push(basePath);
    return;
  }
  for (const [name, child] of Object.entries(node.children)) {
    const next = basePath === '/' ? `/${name}` : `${basePath}/${name}`;
    results.push(next);
    if (child.type === 'dir') {
      findAllPaths(child, next, results);
    }
  }
}

function decodeHex(hexStr: string): string | null {
  const clean = hexStr.replace(/\s+/g, '');
  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    return null;
  }
  let out = '';
  for (let i = 0; i < clean.length; i += 2) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  }
  return out;
}

export function TerminalApp() {
  const [cwd, setCwd] = useState('/home/cpc-it');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [hintLevel, setHintLevel] = useState(0);
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      type: 'accent',
      text: 'CPC-IT Linux Terminal v2.6 — Holiday CTF Challenge (Medium)',
    },
    {
      type: 'out',
      text: 'Objective: Find the 4-digit PIN to unlock the IT Manager Office door.',
    },
    {
      type: 'out',
      text: 'Type "help" for available commands, or "ls" to start exploring.\n',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const pushLines = (newLines: TerminalLine[]) => {
    setLines((prev) => [...prev, ...newLines]);
  };

  const runCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    const promptPath = cwd === '/home/cpc-it' ? '~' : cwd.replace('/home/cpc-it', '~');
    const cmdEcho: TerminalLine = { type: 'cmd', text: `cpc-it@office:${promptPath}$ ${trimmed}` };

    if (!trimmed) {
      pushLines([cmdEcho]);
      return;
    }

    setHistory((prev) => [trimmed, ...prev.slice(0, 39)]);
    setHistIdx(-1);

    const tokens = trimmed.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args = tokens.slice(1);

    if (cmd === 'clear') {
      setLines([]);
      return;
    }

    if (cmd === 'help') {
      pushLines([
        cmdEcho,
        {
          type: 'out',
          text: [
            'Available commands:',
            '  ls [-a] [path]       List directory contents (-a reveals hidden files)',
            '  cd <dir>             Change directory',
            '  pwd                  Print current working directory',
            '  cat <file>           Display file contents',
            '  find [keyword]       Search for files across the filesystem',
            '  grep <word> <file>   Search matching lines in a file',
            '  base64 -d <file|str> Decode Base64 from a file path or raw string',
            '  xxd -r -p <hex>      Convert hex string to ASCII (alias: hexdecode)',
            '  whoami               Print current user',
            '  hint                 Get a progressive CTF hint',
            '  clear                Clear terminal screen',
          ].join('\n'),
        },
      ]);
      return;
    }

    if (cmd === 'whoami') {
      pushLines([cmdEcho, { type: 'out', text: 'cpc-it' }]);
      return;
    }

    if (cmd === 'pwd') {
      pushLines([cmdEcho, { type: 'out', text: cwd }]);
      return;
    }

    if (cmd === 'hint') {
      const hints = [
        'Hint 1/3: Check README.txt and the audit logs in logs/.',
        'Hint 2/3: Some security directories are hidden (dot-prefixed).',
        'Hint 3/3: Check /home/cpc-it/.vault/cipher.txt (IT Manager) and /home/cpc-it/.mahanama/cipher.txt (Mr. Mahanama).',
      ];
      const msg = hints[Math.min(hintLevel, hints.length - 1)];
      setHintLevel((n) => Math.min(n + 1, hints.length - 1));
      pushLines([cmdEcho, { type: 'accent', text: msg }]);
      return;
    }

    if (cmd === 'ls') {
      const showAll = args.some((a) => a === '-a' || a === '-la' || a === '-al');
      const pathArg = args.find((a) => !a.startsWith('-')) ?? '.';
      const targetPath = resolvePath(cwd, pathArg);
      const node = getNode(targetPath);
      if (!node) {
        pushLines([cmdEcho, { type: 'err', text: `ls: cannot access '${pathArg}': No such file or directory` }]);
        return;
      }
      if (node.type === 'file') {
        pushLines([cmdEcho, { type: 'out', text: pathArg }]);
        return;
      }
      const names = Object.entries(node.children)
        .filter(([name]) => showAll || !name.startsWith('.'))
        .map(([name, child]) => (child.type === 'dir' ? `${name}/` : name))
        .sort();
      pushLines([cmdEcho, { type: 'out', text: names.join('   ') || '(empty)' }]);
      return;
    }

    if (cmd === 'cd') {
      const targetArg = args[0] === '~' || !args[0] ? '/home/cpc-it' : args[0];
      const targetPath = resolvePath(cwd, targetArg);
      const node = getNode(targetPath);
      if (!node || node.type !== 'dir') {
        pushLines([cmdEcho, { type: 'err', text: `cd: ${args[0]}: Not a directory` }]);
        return;
      }
      setCwd(targetPath);
      pushLines([cmdEcho]);
      return;
    }

    if (cmd === 'cat') {
      if (!args[0]) {
        pushLines([cmdEcho, { type: 'err', text: 'Usage: cat <file>' }]);
        return;
      }
      const targetPath = resolvePath(cwd, args[0]);
      const node = getNode(targetPath);
      if (!node) {
        pushLines([cmdEcho, { type: 'err', text: `cat: ${args[0]}: No such file or directory` }]);
        return;
      }
      if (node.type === 'dir') {
        pushLines([cmdEcho, { type: 'err', text: `cat: ${args[0]}: Is a directory` }]);
        return;
      }
      pushLines([cmdEcho, { type: 'out', text: node.content }]);
      return;
    }

    if (cmd === 'find') {
      const keyword = (args[0] || '').toLowerCase();
      const all: string[] = [];
      findAllPaths(VFS, '/', all);
      const matches = all.filter((p) => p.startsWith('/home/cpc-it') && p.toLowerCase().includes(keyword));
      pushLines([cmdEcho, { type: 'out', text: matches.join('\n') || '(no matches)' }]);
      return;
    }

    if (cmd === 'grep') {
      if (args.length < 2) {
        pushLines([cmdEcho, { type: 'err', text: 'Usage: grep <keyword> <file>' }]);
        return;
      }
      const [word, fileArg] = args;
      const node = getNode(resolvePath(cwd, fileArg));
      if (!node || node.type !== 'file') {
        pushLines([cmdEcho, { type: 'err', text: `grep: ${fileArg}: No such file` }]);
        return;
      }
      const matched = node.content
        .split('\n')
        .filter((l) => l.toLowerCase().includes(word.toLowerCase()));
      pushLines([cmdEcho, { type: 'out', text: matched.join('\n') || '(no matching lines)' }]);
      return;
    }

    if (cmd === 'base64') {
      const decodeFlag = args.includes('-d') || args.includes('--decode');
      const target = args.find((a) => !a.startsWith('-'));
      if (!decodeFlag || !target) {
        pushLines([cmdEcho, { type: 'err', text: 'Usage: base64 -d <file_or_base64_string>' }]);
        return;
      }
      let b64Text = target;
      const node = getNode(resolvePath(cwd, target));
      if (node && node.type === 'file') {
        b64Text = node.content.trim();
      }
      try {
        const decoded = atob(b64Text);
        pushLines([cmdEcho, { type: 'accent', text: decoded }]);
      } catch {
        pushLines([cmdEcho, { type: 'err', text: 'base64: invalid base64 input' }]);
      }
      return;
    }

    if (cmd === 'xxd' || cmd === 'hexdecode') {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) {
        pushLines([cmdEcho, { type: 'err', text: 'Usage: xxd -r -p <hex_string>' }]);
        return;
      }
      const decoded = decodeHex(target);
      if (!decoded) {
        pushLines([cmdEcho, { type: 'err', text: 'Invalid hexadecimal string.' }]);
        return;
      }
      pushLines([cmdEcho, { type: 'accent', text: decoded }]);
      return;
    }

    pushLines([
      cmdEcho,
      { type: 'err', text: `bash: ${cmd}: command not found (type "help" for commands)` },
    ]);
  };

  const promptPath = cwd === '/home/cpc-it' ? '~' : cwd.replace('/home/cpc-it', '~');

  return (
    <div
      className="win-terminal"
      onClick={() => inputRef.current?.focus()}
    >
      <div ref={scrollRef} className="win-terminal-output">
        {lines.map((line, i) => (
          <pre key={i} className={`win-term-line ${line.type}`}>
            {line.text}
          </pre>
        ))}
      </div>
      <form
        className="win-terminal-input-row"
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
      >
        <span className="win-term-prompt">cpc-it@office:{promptPath}$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              const next = Math.min(histIdx + 1, history.length - 1);
              if (next >= 0 && history[next]) {
                setHistIdx(next);
                setInput(history[next]);
              }
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const next = histIdx - 1;
              if (next >= 0 && history[next]) {
                setHistIdx(next);
                setInput(history[next]);
              } else {
                setHistIdx(-1);
                setInput('');
              }
            }
          }}
          placeholder="Type a command (e.g. ls, cat README.txt, help)..."
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
      </form>
    </div>
  );
}
