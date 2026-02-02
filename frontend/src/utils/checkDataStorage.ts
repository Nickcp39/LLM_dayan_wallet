/**
 * 检查本地数据存储位置和状态
 * 在浏览器控制台中运行此函数来查看数据存储信息
 */

import { db } from '../db/database';

export async function checkDataStorage() {
  const info: {
    databaseName: string;
    databaseVersion: number;
    isOpen: boolean;
    tables: Array<{ name: string; count: number }>;
    storageLocation: string;
    browserInfo: string;
  } = {
    databaseName: 'RichDadDB',
    databaseVersion: 0,
    isOpen: false,
    tables: [],
    storageLocation: '',
    browserInfo: ''
  };

  try {
    // 检查数据库状态
    info.isOpen = db.isOpen();
    if (!info.isOpen) {
      await db.open();
      info.isOpen = true;
    }
    
    info.databaseVersion = db.verno;

    // 检查所有表的数据量
    const tableNames = [
      'transactions',
      'assets',
      'debts',
      'recurringBills',
      'emergencyFund',
      'pKeep',
      'seedAssets',
      'userSettings'
    ];

    for (const tableName of tableNames) {
      try {
        const table = db.table(tableName);
        const count = await table.count();
        info.tables.push({ name: tableName, count });
      } catch (e) {
        info.tables.push({ name: tableName, count: -1 }); // -1 表示表不存在或错误
      }
    }

    // 获取浏览器信息
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Chrome')) {
      info.browserInfo = 'Chrome';
      info.storageLocation = `%LOCALAPPDATA%\\Google\\Chrome\\User Data\\Default\\IndexedDB\\http_localhost_*\\RichDadDB.indexeddb.leveldb\\`;
    } else if (userAgent.includes('Edge')) {
      info.browserInfo = 'Edge';
      info.storageLocation = `%LOCALAPPDATA%\\Microsoft\\Edge\\User Data\\Default\\IndexedDB\\http_localhost_*\\RichDadDB.indexeddb.leveldb\\`;
    } else if (userAgent.includes('Firefox')) {
      info.browserInfo = 'Firefox';
      info.storageLocation = `~/.mozilla/firefox/.../storage/default/http+++localhost+*/idb/`;
    } else {
      info.browserInfo = 'Unknown';
      info.storageLocation = '请查看浏览器开发者工具的 Application/Storage 标签';
    }

    // 输出详细信息
    console.log('=== 本地数据存储检查 ===');
    console.log('数据库名称:', info.databaseName);
    console.log('数据库版本:', info.databaseVersion);
    console.log('数据库状态:', info.isOpen ? '已打开' : '未打开');
    console.log('浏览器类型:', info.browserInfo);
    console.log('存储位置:', info.storageLocation);
    console.log('\n=== 数据表统计 ===');
    info.tables.forEach(table => {
      if (table.count >= 0) {
        console.log(`${table.name}: ${table.count} 条记录`);
      } else {
        console.log(`${table.name}: 表不存在或无法访问`);
      }
    });

    // 检查是否有数据
    const totalRecords = info.tables.reduce((sum, t) => sum + (t.count > 0 ? t.count : 0), 0);
    console.log('\n=== 总结 ===');
    if (totalRecords > 0) {
      console.log(`✅ 数据库中有 ${totalRecords} 条记录`);
    } else {
      console.log('⚠️ 数据库中没有数据');
    }

    return info;
  } catch (error) {
    console.error('检查数据存储时出错:', error);
    throw error;
  }
}

// 在浏览器控制台中可以直接调用
if (typeof window !== 'undefined') {
  (window as any).checkDataStorage = checkDataStorage;
}
