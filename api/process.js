// SQL Query Formatter API
// Formats and beautifies SQL queries with syntax highlighting

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE', 'CREATE',
  'TABLE', 'DROP', 'ALTER', 'INDEX', 'VIEW', 'JOIN', 'INNER', 'LEFT',
  'RIGHT', 'OUTER', 'FULL', 'CROSS', 'ON', 'AND', 'OR', 'NOT', 'NULL',
  'IS', 'IN', 'EXISTS', 'BETWEEN', 'LIKE', 'ORDER', 'BY', 'GROUP',
  'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'ALL', 'DISTINCT', 'AS',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'IF', 'WHILE', 'FOR',
  'RETURN', 'DECLARE', 'SET', 'VALUES', 'INTO', 'DEFAULT', 'PRIMARY',
  'KEY', 'FOREIGN', 'REFERENCES', 'UNIQUE', 'CHECK', 'CONSTRAINT',
  'AUTO_INCREMENT', 'IDENTITY', 'SERIAL', 'COMMIT', 'ROLLBACK',
  'TRANSACTION', 'GRANT', 'REVOKE', 'PRIVILEGES', 'TO', 'WITH',
  'RECURSIVE', 'WINDOW', 'OVER', 'PARTITION', 'ROW', 'ROWS',
  'RANGE', 'UNBOUNDED', 'PRECEDING', 'FOLLOWING', 'CURRENT', 'ROW'
];

const SQL_FUNCTIONS = [
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'LENGTH', 'SUBSTRING',
  'CONCAT', 'UPPER', 'LOWER', 'TRIM', 'REPLACE', 'COALESCE',
  'NULLIF', 'CAST', 'CONVERT', 'DATE', 'TIME', 'DATETIME',
  'NOW', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP',
  'EXTRACT', 'YEAR', 'MONTH', 'DAY', 'HOUR', 'MINUTE', 'SECOND',
  'ROUND', 'FLOOR', 'CEILING', 'ABS', 'POWER', 'SQRT', 'MOD',
  'LEFT', 'RIGHT', 'CHARINDEX', 'PATINDEX', 'REVERSE', 'SPACE',
  'REPLICATE', 'STUFF', 'FORMAT', 'PARSE', 'TRY_CAST', 'TRY_CONVERT',
  'JSON_VALUE', 'JSON_QUERY', 'STRING_AGG', 'ARRAY_AGG'
];

function tokenize(sql) {
  const tokens = [];
  let i = 0;
  sql = sql.trim();

  while (i < sql.length) {
    // Skip whitespace
    if (/\s/.test(sql[i])) {
      let ws = '';
      while (i < sql.length && /\s/.test(sql[i])) {
        ws += sql[i];
        i++;
      }
      tokens.push({ type: 'whitespace', value: ws });
      continue;
    }

    // Single-line comments
    if (sql.substring(i, i + 2) === '--') {
      let comment = '';
      while (i < sql.length && sql[i] !== '\n') {
        comment += sql[i];
        i++;
      }
      tokens.push({ type: 'comment', value: comment });
      continue;
    }

    // Multi-line comments
    if (sql.substring(i, i + 2) === '/*') {
      let comment = '';
      while (i < sql.length - 1 && sql.substring(i, i + 2) !== '*/') {
        comment += sql[i];
        i++;
      }
      if (i < sql.length - 1) {
        comment += '*/';
        i += 2;
      }
      tokens.push({ type: 'comment', value: comment });
      continue;
    }

    // Strings (single quotes)
    if (sql[i] === "'") {
      let str = "'";
      i++;
      while (i < sql.length && sql[i] !== "'") {
        if (sql[i] === '\\' && i + 1 < sql.length) {
          str += sql[i] + sql[i + 1];
          i += 2;
        } else {
          str += sql[i];
          i++;
        }
      }
      if (i < sql.length) {
        str += "'";
        i++;
      }
      tokens.push({ type: 'string', value: str });
      continue;
    }

    // Strings (double quotes for identifiers)
    if (sql[i] === '"') {
      let str = '"';
      i++;
      while (i < sql.length && sql[i] !== '"') {
        if (sql[i] === '\\' && i + 1 < sql.length) {
          str += sql[i] + sql[i + 1];
          i += 2;
        } else {
          str += sql[i];
          i++;
        }
      }
      if (i < sql.length) {
        str += '"';
        i++;
      }
      tokens.push({ type: 'identifier', value: str });
      continue;
    }

    // Backtick identifiers (MySQL)
    if (sql[i] === '`') {
      let str = '`';
      i++;
      while (i < sql.length && sql[i] !== '`') {
        str += sql[i];
        i++;
      }
      if (i < sql.length) {
        str += '`';
        i++;
      }
      tokens.push({ type: 'identifier', value: str });
      continue;
    }

    // Square bracket identifiers (SQL Server)
    if (sql[i] === '[') {
      let str = '[';
      i++;
      while (i < sql.length && sql[i] !== ']') {
        str += sql[i];
        i++;
      }
      if (i < sql.length) {
        str += ']';
        i++;
      }
      tokens.push({ type: 'identifier', value: str });
      continue;
    }

    // Numbers
    if (/\d/.test(sql[i]) || (sql[i] === '.' && /\d/.test(sql[i + 1] || ''))) {
      let num = '';
      while (i < sql.length && (/\d/.test(sql[i]) || sql[i] === '.')) {
        num += sql[i];
        i++;
      }
      // Handle scientific notation
      if (sql[i] && /[eE]/.test(sql[i])) {
        num += sql[i];
        i++;
        if (sql[i] && /[+-]/.test(sql[i])) {
          num += sql[i];
          i++;
        }
        while (i < sql.length && /\d/.test(sql[i])) {
          num += sql[i];
          i++;
        }
      }
      tokens.push({ type: 'number', value: num });
      continue;
    }

    // Operators and punctuation
    const operators = ['<>', '!=', '>=', '<=', '||', '&&', '::', '->>', '->', '=>'];
    const singleOps = ['+', '-', '*', '/', '=', '<', '>', '(', ')', ',', ';', '.'];

    let foundOp = false;
    for (const op of operators) {
      if (sql.substring(i, i + op.length) === op) {
        tokens.push({ type: 'operator', value: op });
        i += op.length;
        foundOp = true;
        break;
      }
    }
    if (foundOp) continue;

    if (singleOps.includes(sql[i])) {
      tokens.push({ type: 'operator', value: sql[i] });
      i++;
      continue;
    }

    // Words (keywords, identifiers, functions)
    if (/[a-zA-Z_]/.test(sql[i])) {
      let word = '';
      while (i < sql.length && /[a-zA-Z0-9_]/.test(sql[i])) {
        word += sql[i];
        i++;
      }

      const upperWord = word.toUpperCase();
      if (SQL_KEYWORDS.includes(upperWord)) {
        tokens.push({ type: 'keyword', value: upperWord });
      } else if (SQL_FUNCTIONS.includes(upperWord)) {
        tokens.push({ type: 'function', value: word });
      } else {
        tokens.push({ type: 'identifier', value: word });
      }
      continue;
    }

    // Unknown character
    tokens.push({ type: 'unknown', value: sql[i] });
    i++;
  }

  return tokens;
}

function formatSQL(tokens) {
  let result = '';
  let indent = 0;
  const indentSize = 2;
  let prevToken = null;

  const indentIncreaseKeywords = ['SELECT', 'WHERE', 'JOIN', 'INNER JOIN', 'LEFT JOIN',
    'RIGHT JOIN', 'OUTER JOIN', 'FULL JOIN', 'CROSS JOIN', 'ON', 'AND', 'OR', 'GROUP BY',
    'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'UNION ALL', 'VALUES'];

  const newlineKeywords = ['SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER JOIN', 'LEFT JOIN',
    'RIGHT JOIN', 'OUTER JOIN', 'FULL JOIN', 'CROSS JOIN', 'GROUP BY', 'ORDER BY',
    'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'UNION ALL', 'INSERT INTO', 'UPDATE', 'DELETE',
    'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE'];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const nextToken = tokens[i + 1];

    if (token.type === 'whitespace') {
      // Collapse multiple spaces into one, unless after comma
      if (result && !result.endsWith(' ') && !result.endsWith('\n')) {
        result += ' ';
      }
      continue;
    }

    if (token.type === 'comment') {
      result += token.value;
      if (nextToken && nextToken.type !== 'whitespace') {
        result += '\n' + ' '.repeat(indent * indentSize);
      }
      continue;
    }

    // Handle keywords that start new lines
    if (token.type === 'keyword') {
      if (newlineKeywords.includes(token.value)) {
        if (result && !result.endsWith('\n')) {
          result += '\n';
        }
        result += ' '.repeat(indent * indentSize);
      } else if (['AND', 'OR'].includes(token.value)) {
        // AND and OR typically go on new line with extra indent in WHERE clauses
        if (result && !result.endsWith('\n')) {
          result += '\n';
        }
        result += ' '.repeat((indent + 1) * indentSize);
      }
    }

    // Handle comma - put on new line for SELECT columns
    if (token.type === 'operator' && token.value === ',' && prevToken) {
      result += token.value;
      // Check if we're in a SELECT list (next non-whitespace is likely a column)
      if (nextToken && (nextToken.type === 'identifier' || nextToken.type === 'function')) {
        result += '\n' + ' '.repeat((indent + 1) * indentSize);
      } else {
        result += ' ';
      }
      prevToken = token;
      continue;
    }

    // Add token value
    result += token.value;

    // Add space after keywords (except specific cases)
    if (token.type === 'keyword' && nextToken && nextToken.type !== 'whitespace' &&
        nextToken.type !== 'operator' && nextToken.value !== '(') {
      result += ' ';
    }

    // Add space after commas
    if (token.type === 'operator' && token.value === ',' &&
        nextToken && nextToken.type !== 'whitespace') {
      result += ' ';
    }

    prevToken = token;
  }

  // Clean up extra whitespace
  result = result.replace(/\n\s*\n/g, '\n').trim();

  return result;
}

function highlightSQL(tokens) {
  let html = '';

  for (const token of tokens) {
    switch (token.type) {
      case 'keyword':
        html += `<span class="sql-keyword">${escapeHtml(token.value)}</span>`;
        break;
      case 'function':
        html += `<span class="sql-function">${escapeHtml(token.value)}</span>`;
        break;
      case 'string':
        html += `<span class="sql-string">${escapeHtml(token.value)}</span>`;
        break;
      case 'number':
        html += `<span class="sql-number">${escapeHtml(token.value)}</span>`;
        break;
      case 'comment':
        html += `<span class="sql-comment">${escapeHtml(token.value)}</span>`;
        break;
      case 'identifier':
        html += `<span class="sql-identifier">${escapeHtml(token.value)}</span>`;
        break;
      case 'operator':
        html += `<span class="sql-operator">${escapeHtml(token.value)}</span>`;
        break;
      default:
        html += escapeHtml(token.value);
    }
  }

  return html;
}

function escapeHtml(text) {
  const div = { toString: () => text };
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function minifySQL(sql) {
  return sql
    .replace(/\s+/g, ' ')
    .replace(/\s*([,;()])\s*/g, '$1')
    .trim();
}

module.exports = (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { sql, action = 'format' } = req.body || {};

  if (!sql || typeof sql !== 'string') {
    return res.status(400).json({ error: 'SQL query is required' });
  }

  try {
    const tokens = tokenize(sql);

    let result;
    switch (action) {
      case 'format':
        result = formatSQL(tokens);
        break;
      case 'highlight':
        result = highlightSQL(tokens);
        break;
      case 'minify':
        result = minifySQL(sql);
        break;
      case 'tokens':
        result = tokens;
        break;
      default:
        return res.status(400).json({ error: 'Invalid action. Use: format, highlight, minify, tokens' });
    }

    res.json({
      success: true,
      action,
      result,
      originalLength: sql.length,
      resultLength: typeof result === 'string' ? result.length : JSON.stringify(result).length
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to process SQL query',
      message: error.message
    });
  }
};
