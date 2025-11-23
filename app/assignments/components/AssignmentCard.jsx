export default function AssignmentCard({ assignment, isSelected, onClick }) {
  const formatDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getAssignmentStatus = (assignment) => {
    if (!assignment.dueDate) return 'not-started';
    const dueDate = new Date(assignment.dueDate);
    const now = new Date();
    if (dueDate < now) return 'completed';
    // For now, default to in-progress if not past due
    return 'in-progress';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'not-started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'in-progress':
        return 'In Progress';
      case 'not-started':
        return 'Not Started';
      default:
        return 'Unknown';
    }
  };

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
          {assignment.title}
        </h3>
      </div>
      
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
        {assignment.course ? assignment.course.code || assignment.course.name : 'No course'}
      </p>

      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-600 dark:text-gray-300">
          {assignment.dueDate ? `Due: ${formatDate(assignment.dueDate)}` : 'No due date'}
        </span>
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(getAssignmentStatus(assignment))}`}>
          {getStatusLabel(getAssignmentStatus(assignment))}
        </span>
      </div>
    </div>
  );
}

