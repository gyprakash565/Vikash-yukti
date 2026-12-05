// src/lib/validateUsername.js
export function validatePythonIdentifier(name) {
  if (!name || name.trim().length === 0) {
    return { valid: false, error: "Username cannot be empty!" };
  }

  const trimmed = name.trim();

  // Python rule: cannot start with a digit
  if (/^[0-9]/.test(trimmed)) {
    return { valid: false, error: "Username cannot start with a number (Python identifier rule)!" };
  }

  // Python rule: only letters, digits, and underscores
  const pythonIdentifierRegex = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
  if (!pythonIdentifierRegex.test(trimmed)) {
    return { 
      valid: false, 
      error: "Spaces & special symbols are not allowed! Use only letters, numbers, and underscores (_)." 
    };
  }

  if (trimmed.length < 3 || trimmed.length > 20) {
    return { valid: false, error: "Username must be between 3 and 20 characters long." };
  }

  return { valid: true, error: "" };
}