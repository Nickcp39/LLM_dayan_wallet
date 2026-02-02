import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('UI Constraints - Cash Flow Only', () => {
  const forbiddenTerms = [
    'net worth',
    'total assets',
    '净资产',
    'portfolio value',
    '总资产',
    '资产价值',
    'asset value',
    'market value',
    '市值',
    'balance',
    '账户余额'
  ];

  const getAllComponentFiles = (dir: string = 'frontend/src'): string[] => {
    const files: string[] = [];
    try {
      const entries = readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory() && !entry.name.includes('node_modules')) {
          files.push(...getAllComponentFiles(fullPath));
        } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // 忽略不存在的目录
    }
    return files;
  };

  it('should never display asset values or net worth', () => {
    const components = getAllComponentFiles();
    let violations: string[] = [];

    components.forEach(file => {
      try {
        const content = readFileSync(file, 'utf-8').toLowerCase();
        forbiddenTerms.forEach(term => {
          if (content.includes(term.toLowerCase())) {
            violations.push(`${file}: contains "${term}"`);
          }
        });
      } catch (error) {
        // 忽略读取错误
      }
    });

    expect(violations).toEqual([]);
  });

  it('should only allow passive_income and essential_expense types', () => {
    const dbSchema = readFileSync('frontend/src/db/database.ts', 'utf-8');
    expect(dbSchema).toContain("'passive_income' | 'essential_expense'");
    expect(dbSchema).not.toContain("'income' | 'expense'");
  });

  it('should not have calculateNetWorth function', () => {
    const engineCode = readFileSync('frontend/src/services/CashFlowEngine.ts', 'utf-8');
    expect(engineCode).not.toContain('calculateNetWorth');
    expect(engineCode).not.toContain('calculateTotalAssets');
    expect(engineCode).not.toContain('calculatePortfolioValue');
  });
});
