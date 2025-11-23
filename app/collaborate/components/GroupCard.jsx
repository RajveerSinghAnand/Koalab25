export default function GroupCard({ group, isSelected, onClick }) {
  const memberCount = group.members?.length || 0;

  return (
    <div
      onClick={onClick}
      className={`
        p-4 rounded-lg border cursor-pointer transition-all
        ${isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-950 dark:border-blue-400' 
          : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-700'
        }
      `}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm line-clamp-2">
          {group.name}
        </h3>
      </div>
      
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {memberCount} {memberCount === 1 ? 'member' : 'members'}
      </p>
    </div>
  );
}

