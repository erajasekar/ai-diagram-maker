/**
 * Default exclusion patterns for code repository file selection
 * These patterns are automatically applied when fetching repository trees
 * to exclude common files/directories that are typically not relevant for diagram generation
 */

export interface ExclusionPattern {
  pattern: string;
  description: string;
  category: string;
}

/**
 * Common patterns to exclude by default when selecting repository files
 * Organized by category for easy maintenance and updates
 */
export const DEFAULT_EXCLUSION_PATTERNS: ExclusionPattern[] = [
  // Hidden files and directories (starting with .)
  {
    pattern: ".*",
    description: "Hidden files and directories",
    category: "hidden",
  },
  
  // Version Control
  {
    pattern: ".git/**",
    description: "Git repository metadata",
    category: "version-control",
  },
  {
    pattern: ".svn/**",
    description: "SVN repository metadata",
    category: "version-control",
  },
  {
    pattern: ".hg/**",
    description: "Mercurial repository metadata",
    category: "version-control",
  },
  
  // Dependencies and Package Managers
  {
    pattern: "node_modules/**",
    description: "Node.js dependencies",
    category: "dependencies",
  },
  {
    pattern: "vendor/**",
    description: "Vendor dependencies (PHP, Go, etc.)",
    category: "dependencies",
  },
  {
    pattern: "bower_components/**",
    description: "Bower dependencies",
    category: "dependencies",
  },
  {
    pattern: "jspm_packages/**",
    description: "JSPM dependencies",
    category: "dependencies",
  },
  {
    pattern: "venv/**",
    description: "Python virtual environment",
    category: "dependencies",
  },
  {
    pattern: "env/**",
    description: "Python virtual environment",
    category: "dependencies",
  },
  {
    pattern: ".venv/**",
    description: "Python virtual environment",
    category: "dependencies",
  },
  {
    pattern: "__pycache__/**",
    description: "Python bytecode cache",
    category: "dependencies",
  },
  {
    pattern: "*.pyc",
    description: "Python compiled files",
    category: "dependencies",
  },
  {
    pattern: "*.pyo",
    description: "Python optimized files",
    category: "dependencies",
  },
  {
    pattern: "*.pyd",
    description: "Python dynamic modules",
    category: "dependencies",
  },
  
  // Build Output and Compiled Files
  {
    pattern: "dist/**",
    description: "Distribution/build output",
    category: "build",
  },
  {
    pattern: "build/**",
    description: "Build output",
    category: "build",
  },
  {
    pattern: "out/**",
    description: "Output directory",
    category: "build",
  },
  {
    pattern: "target/**",
    description: "Build target (Java, Rust, etc.)",
    category: "build",
  },
  {
    pattern: "bin/**",
    description: "Binary output",
    category: "build",
  },
  {
    pattern: "obj/**",
    description: "Object files",
    category: "build",
  },
  {
    pattern: "*.o",
    description: "Object files",
    category: "build",
  },
  {
    pattern: "*.so",
    description: "Shared object files",
    category: "build",
  },
  {
    pattern: "*.dll",
    description: "Dynamic link libraries",
    category: "build",
  },
  {
    pattern: "*.exe",
    description: "Executable files",
    category: "build",
  },
  {
    pattern: "*.class",
    description: "Java compiled classes",
    category: "build",
  },
  {
    pattern: "*.jar",
    description: "Java archive files",
    category: "build",
  },
  {
    pattern: "*.war",
    description: "Web application archive",
    category: "build",
  },
  
  // IDE and Editor Files
  {
    pattern: ".idea/**",
    description: "IntelliJ IDEA settings",
    category: "ide",
  },
  {
    pattern: ".vscode/**",
    description: "VS Code settings",
    category: "ide",
  },
  {
    pattern: ".vs/**",
    description: "Visual Studio settings",
    category: "ide",
  },
  {
    pattern: "*.swp",
    description: "Vim swap files",
    category: "ide",
  },
  {
    pattern: "*.swo",
    description: "Vim swap files",
    category: "ide",
  },
  {
    pattern: "*~",
    description: "Backup files",
    category: "ide",
  },
  {
    pattern: ".DS_Store",
    description: "macOS folder metadata",
    category: "ide",
  },
  {
    pattern: "Thumbs.db",
    description: "Windows thumbnail cache",
    category: "ide",
  },
  {
    pattern: "desktop.ini",
    description: "Windows folder settings",
    category: "ide",
  },
  {
    pattern: ".project",
    description: "Eclipse project file",
    category: "ide",
  },
  {
    pattern: ".classpath",
    description: "Eclipse classpath file",
    category: "ide",
  },
  {
    pattern: ".settings/**",
    description: "Eclipse settings",
    category: "ide",
  },
  {
    pattern: "*.sublime-*",
    description: "Sublime Text files",
    category: "ide",
  },
  {
    pattern: ".atom/**",
    description: "Atom editor files",
    category: "ide",
  },
  
  // Test Coverage and Reports
  {
    pattern: "coverage/**",
    description: "Test coverage reports",
    category: "test",
  },
  {
    pattern: ".coverage",
    description: "Python coverage data",
    category: "test",
  },
  {
    pattern: "htmlcov/**",
    description: "HTML coverage reports",
    category: "test",
  },
  {
    pattern: ".nyc_output/**",
    description: "NYC coverage output",
    category: "test",
  },
  {
    pattern: "*.lcov",
    description: "LCOV coverage files",
    category: "test",
  },
  
  // Logs and Temporary Files
  {
    pattern: "*.log",
    description: "Log files",
    category: "logs",
  },
  {
    pattern: "logs/**",
    description: "Log directories",
    category: "logs",
  },
  {
    pattern: "*.tmp",
    description: "Temporary files",
    category: "temp",
  },
  {
    pattern: "tmp/**",
    description: "Temporary directories",
    category: "temp",
  },
  {
    pattern: "temp/**",
    description: "Temporary directories",
    category: "temp",
  },
  
  // Cache Directories
  {
    pattern: ".cache/**",
    description: "Cache directories",
    category: "cache",
  },
  {
    pattern: ".parcel-cache/**",
    description: "Parcel bundler cache",
    category: "cache",
  },
  {
    pattern: ".next/**",
    description: "Next.js build cache",
    category: "cache",
  },
  {
    pattern: ".nuxt/**",
    description: "Nuxt.js build cache",
    category: "cache",
  },
  {
    pattern: ".turbo/**",
    description: "Turborepo cache",
    category: "cache",
  },
  
  // Documentation Build Output
  {
    pattern: "_site/**",
    description: "Jekyll build output",
    category: "docs",
  },
  {
    pattern: ".docusaurus/**",
    description: "Docusaurus build output",
    category: "docs",
  },
  {
    pattern: "site/**",
    description: "MkDocs build output",
    category: "docs",
  },
  
  // Package Manager Lock Files (often very large)
  {
    pattern: "package-lock.json",
    description: "NPM lock file",
    category: "lock-files",
  },
  {
    pattern: "yarn.lock",
    description: "Yarn lock file",
    category: "lock-files",
  },
  {
    pattern: "pnpm-lock.yaml",
    description: "PNPM lock file",
    category: "lock-files",
  },
  {
    pattern: "Gemfile.lock",
    description: "Ruby Bundler lock file",
    category: "lock-files",
  },
  {
    pattern: "Cargo.lock",
    description: "Rust Cargo lock file",
    category: "lock-files",
  },
  {
    pattern: "composer.lock",
    description: "PHP Composer lock file",
    category: "lock-files",
  },
  {
    pattern: "poetry.lock",
    description: "Python Poetry lock file",
    category: "lock-files",
  },
  {
    pattern: "Pipfile.lock",
    description: "Python Pipenv lock file",
    category: "lock-files",
  },
  
  // License Files
  {
    pattern: "LICENSE",
    description: "License file",
    category: "license",
  },
  {
    pattern: "LICENSE.*",
    description: "License files with extensions",
    category: "license",
  },
  {
    pattern: "LICENCE",
    description: "License file (British spelling)",
    category: "license",
  },
  {
    pattern: "LICENCE.*",
    description: "License files with extensions (British spelling)",
    category: "license",
  },
  {
    pattern: "COPYING",
    description: "GNU license file",
    category: "license",
  },
  {
    pattern: "COPYING.*",
    description: "GNU license files with extensions",
    category: "license",
  },
  
  // Docker Files
  {
    pattern: "Dockerfile",
    description: "Docker container definition",
    category: "docker",
  },
  {
    pattern: "Dockerfile.*",
    description: "Docker container definitions with suffixes",
    category: "docker",
  },
  {
    pattern: "docker-compose.yml",
    description: "Docker Compose configuration",
    category: "docker",
  },
  {
    pattern: "docker-compose.yaml",
    description: "Docker Compose configuration",
    category: "docker",
  },
  {
    pattern: "docker-compose.*.yml",
    description: "Docker Compose environment-specific configs",
    category: "docker",
  },
  {
    pattern: "docker-compose.*.yaml",
    description: "Docker Compose environment-specific configs",
    category: "docker",
  },
  {
    pattern: ".dockerignore",
    description: "Docker ignore file",
    category: "docker",
  },
];

/**
 * Get all exclusion patterns as an array of strings
 */
export function getDefaultExclusionPatterns(): string[] {
  return DEFAULT_EXCLUSION_PATTERNS.map((p) => p.pattern);
}

/**
 * Get exclusion patterns by category
 */
export function getExclusionPatternsByCategory(category: string): string[] {
  return DEFAULT_EXCLUSION_PATTERNS
    .filter((p) => p.category === category)
    .map((p) => p.pattern);
}

/**
 * Get all unique categories
 */
export function getExclusionCategories(): string[] {
  const categories = new Set(DEFAULT_EXCLUSION_PATTERNS.map((p) => p.category));
  return Array.from(categories).sort();
}

/**
 * Check if a path should be excluded based on default patterns
 * This function handles both file paths and directory paths
 */
export function shouldExcludeByDefault(path: string): boolean {
  const patterns = getDefaultExclusionPatterns();
  
  // Check if path starts with . (hidden file/directory)
  const pathParts = path.split("/");
  if (pathParts.some((part) => part.startsWith("."))) {
    return true;
  }
  
  // Check against all patterns
  return patterns.some((pattern) => {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, "\\.")
      .replace(/\*\*/g, "DOUBLESTAR")
      .replace(/\*/g, "[^/]*")
      .replace(/DOUBLESTAR/g, ".*")
      .replace(/\?/g, ".");
    
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(path);
  });
}
