/**
 * 测试数据持久化功能
 * 在浏览器控制台中运行此函数来测试数据是否真正保存
 */

import { db } from '../db/database';
import { Transaction } from '../db/database';

export async function testDataPersistence(userId: string) {
  console.log('=== 开始测试数据持久化 ===');
  console.log('测试用户ID:', userId);
  
  try {
    // 1. 确保数据库已打开
    if (!db.isOpen()) {
      await db.open();
      console.log('✅ 数据库已打开');
    } else {
      console.log('✅ 数据库已打开（之前已打开）');
    }
    
    // 2. 检查数据库版本
    console.log('数据库版本:', db.verno);
    
    // 3. 查询所有交易记录
    const allTransactions = await db.transactions.toArray();
    console.log(`数据库中共有 ${allTransactions.length} 条交易记录`);
    
    // 4. 查询当前用户的交易记录
    const userTransactions = await db.transactions
      .where('userId')
      .equals(userId)
      .toArray();
    console.log(`用户 ${userId} 共有 ${userTransactions.length} 条交易记录`);
    
    // 5. 显示所有不同的userId（用于调试）
    const allUserIds = [...new Set(allTransactions.map(t => t.userId))];
    console.log('数据库中的所有userId:', allUserIds);
    
    // 6. 测试保存一条新数据
    const testTransaction: Transaction = {
      userId,
      type: 'passive_income',
      category: '测试数据',
      amount: 100,
      currency: 'CNY',
      date: new Date().toISOString().split('T')[0],
      updatedAt: Date.now(),
      is_recurring: false,
      recurring: false,
      activityType: 'operating',
      note: '这是测试数据，用于验证持久化'
    };
    
    console.log('\n=== 测试保存数据 ===');
    const testId = await db.transactions.add(testTransaction);
    console.log('✅ 测试数据已保存，ID:', testId);
    
    // 7. 立即验证保存
    const saved = await db.transactions.get(testId);
    if (!saved) {
      throw new Error('❌ 保存失败：数据未写入数据库');
    }
    console.log('✅ 验证保存成功');
    
    // 8. 通过userId查询验证
    const found = await db.transactions
      .where('userId')
      .equals(userId)
      .filter(t => t.id === testId)
      .first();
    
    if (!found) {
      console.error('❌ 警告：无法通过userId查询到刚保存的数据！');
      console.error('这可能意味着userId不匹配');
    } else {
      console.log('✅ 数据持久化验证通过：可以通过userId查询到刚保存的数据');
    }
    
    // 9. 删除测试数据
    await db.transactions.delete(testId);
    console.log('✅ 测试数据已删除');
    
    // 10. 最终统计
    const finalCount = await db.transactions
      .where('userId')
      .equals(userId)
      .count();
    console.log(`\n=== 测试完成 ===`);
    console.log(`用户 ${userId} 最终有 ${finalCount} 条交易记录`);
    
    return {
      success: true,
      totalRecords: allTransactions.length,
      userRecords: userTransactions.length,
      allUserIds,
      testPassed: !!found
    };
  } catch (error) {
    console.error('❌ 测试失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

// 在浏览器控制台中可以直接调用
if (typeof window !== 'undefined') {
  (window as any).testDataPersistence = testDataPersistence;
}
