type TransactionDirection = 'income' | 'expense';

interface Step1DirectionSelectProps {
  onSelect: (direction: TransactionDirection) => void;
  onClose: () => void;
}

const Step1DirectionSelect = ({ onSelect, onClose }: Step1DirectionSelectProps) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold text-gray-800 mb-4">选择类型</h2>
        
        <div className="space-y-3">
          <button
            onClick={() => onSelect('income')}
            className="w-full px-6 py-4 bg-green-600 text-white rounded-md hover:bg-green-700 active:bg-green-800 text-left"
          >
            <div className="font-semibold text-lg">收入 +</div>
            <div className="text-sm opacity-90">工资、股息、租金收入等</div>
            <div className="text-xs opacity-75 mt-1">默认符号：+</div>
          </button>
          
          <button
            onClick={() => onSelect('expense')}
            className="w-full px-6 py-4 bg-red-600 text-white rounded-md hover:bg-red-700 active:bg-red-800 text-left"
          >
            <div className="font-semibold text-lg">支出 -</div>
            <div className="text-sm opacity-90">房租、水电、日常消费等</div>
            <div className="text-xs opacity-75 mt-1">默认符号：-</div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
        >
          取消
        </button>
      </div>
    </div>
  );
};

export default Step1DirectionSelect;
