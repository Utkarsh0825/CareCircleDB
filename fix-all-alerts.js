const fs = require('fs');
const path = require('path');

// Files that need toast imports and alert replacements
const filesToFix = [
  'src/app/dashboard/calendar/[id]/page.tsx',
  'src/app/dashboard/calendar/new/page.tsx',
  'src/app/dashboard/post/page.tsx',
  'src/app/dashboard/notifications/page.tsx',
  'src/app/dashboard/members/page.tsx',
  'src/app/donate/page.tsx',
  'src/app/dashboard/superstars/page.tsx',
  'src/app/dashboard/settings/page.tsx',
  'src/app/patient/create-circle/page.tsx'
];

// Toast import to add
const toastImport = "import { useToast } from '@/hooks/use-toast'";

// Toast hook to add
const toastHook = "const { toast } = useToast()";

// Alert replacements
const alertReplacements = [
  {
    pattern: /alert\('([^']+)'\)/g,
    replacement: (match, message) => {
      if (message.includes('successfully') || message.includes('Success')) {
        return `toast({
          title: "Success",
          description: "${message}",
          variant: "success"
        })`;
      } else if (message.includes('Failed') || message.includes('Error')) {
        return `toast({
          title: "Error", 
          description: "${message}",
          variant: "destructive"
        })`;
      } else {
        return `toast({
          title: "Info",
          description: "${message}",
          variant: "default"
        })`;
      }
    }
  },
  {
    pattern: /alert\(`([^`]+)`\)/g,
    replacement: (match, message) => {
      if (message.includes('successfully') || message.includes('Success')) {
        return `toast({
          title: "Success",
          description: \`${message}\`,
          variant: "success"
        })`;
      } else if (message.includes('Failed') || message.includes('Error')) {
        return `toast({
          title: "Error",
          description: \`${message}\`,
          variant: "destructive"
        })`;
      } else {
        return `toast({
          title: "Info",
          description: \`${message}\`,
          variant: "default"
        })`;
      }
    }
  },
  {
    pattern: /alert\(error\.message \|\| '([^']+)'\)/g,
    replacement: `toast({
      title: "Error",
      description: error.message || '$1',
      variant: "destructive"
    })`
  },
  {
    pattern: /alert\(`Failed to ([^`]+): \${error\.message}`\)/g,
    replacement: `toast({
      title: "Error",
      description: \`Failed to $1: \${error.message}\`,
      variant: "destructive"
    })`
  }
];

function fixFile(filePath) {
  const fullPath = path.join(__dirname, filePath);
  
  if (!fs.existsSync(fullPath)) {
    console.log(`File not found: ${filePath}`);
    return;
  }

  let content = fs.readFileSync(fullPath, 'utf8');
  let modified = false;

  // Add toast import if not present
  if (!content.includes("useToast")) {
    // Find the last import statement
    const importRegex = /import.*from.*['"][^'"]+['"];?\s*\n/g;
    const imports = content.match(importRegex);
    if (imports) {
      const lastImport = imports[imports.length - 1];
      const lastImportIndex = content.lastIndexOf(lastImport);
      const insertIndex = lastImportIndex + lastImport.length;
      content = content.slice(0, insertIndex) + '\n' + toastImport + '\n' + content.slice(insertIndex);
      modified = true;
    }
  }

  // Add toast hook if not present
  if (!content.includes("const { toast } = useToast()")) {
    // Find the component function start
    const componentMatch = content.match(/export default function \w+\(\) \{/);
    if (componentMatch) {
      const insertIndex = componentMatch.index + componentMatch[0].length;
      content = content.slice(0, insertIndex) + '\n  ' + toastHook + '\n' + content.slice(insertIndex);
      modified = true;
    }
  }

  // Replace alerts
  alertReplacements.forEach(({ pattern, replacement }) => {
    if (typeof replacement === 'function') {
      const newContent = content.replace(pattern, replacement);
      if (newContent !== content) {
        content = newContent;
        modified = true;
      }
    } else {
      const newContent = content.replace(pattern, replacement);
      if (newContent !== content) {
        content = newContent;
        modified = true;
      }
    }
  });

  if (modified) {
    fs.writeFileSync(fullPath, content);
    console.log(`Fixed: ${filePath}`);
  } else {
    console.log(`No changes needed: ${filePath}`);
  }
}

// Fix all files
filesToFix.forEach(fixFile);

console.log('All alert replacements completed!');
