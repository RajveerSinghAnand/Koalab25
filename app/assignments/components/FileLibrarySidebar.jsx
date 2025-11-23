'use client';

export default function FileLibrarySidebar({
  files,
  assignments = [],
  courses = [],
  selectedCourse,
  selectedAssignment,
  onCourseSelect,
  onAssignmentSelect,
  onFileClick,
  onCreateAssignment,
  onUploadFile,
  onDeleteFile,
  onDeleteAssignment,
  onDeleteCourse,
}) {
  // Get assignments for the selected course
  const getAssignmentsForCourse = (courseId) => {
    if (!courseId) return [];
    // Handle virtual "Assignments" course for assignments without a course
    if (courseId === 'assignments-default') {
      return assignments.filter(a => !a.courseId);
    }
    return assignments.filter(a => a.courseId === courseId);
  };

  const getFilesForAssignment = (assignmentId) => {
    if (!assignmentId) return [];
    return files.filter((file) => file.assignmentId === assignmentId);
  };

  const getFilesForCourse = (courseId) => {
    if (!courseId) return [];
    return files.filter((file) => file.courseId === courseId && !file.assignmentId);
  };

  return (
    <div className="w-[310px] bg-white rounded-[30px] shadow-[0px_4px_4px_rgba(0,0,0,0.25)] p-6 h-full flex flex-col">
      {/* File Library Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[15px] font-bold text-[#574669]" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
          File Library
        </h3>
        <div className="flex gap-2">
          <button
            onClick={onUploadFile}
            className="w-6 h-6 border-2 border-[#574669] rounded-full flex items-center justify-center hover:bg-[#574669] transition-colors"
            title="Upload File"
          >
            <svg className="w-3 h-3 text-[#574669] hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </button>
          <button
            onClick={onCreateAssignment}
            className="w-6 h-6 border-2 border-[#574669] rounded-full flex items-center justify-center hover:bg-[#574669] transition-colors"
            title="Create Assignment"
          >
            <span className="text-[#574669] hover:text-white text-xs font-bold">+</span>
          </button>
        </div>
      </div>

      <div className="h-[0.5px] bg-[#736EAE] mb-4"></div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Courses Section */}
      <div className="mb-4">
        <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] mb-2">
          <svg className="w-[18px] h-4 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span className="text-sm text-[#736EAE] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
            Courses
          </span>
        </div>

        {/* Course List */}
        <div className="ml-6 space-y-2">
          {courses.length > 0 ? (
            courses.map((course) => {
              const courseAssignments = getAssignmentsForCourse(course.id);
              return (
                <div key={course.id}>
                  <div className="flex items-center gap-2 group">
                    <button
                      onClick={() => onCourseSelect(course.id)}
                      className={`flex items-center gap-2 flex-1 min-w-0 text-left hover:bg-gray-50 rounded px-2 py-1 transition-colors ${
                        selectedCourse === course.id ? 'bg-[#EBEEF5]' : ''
                      }`}
                    >
                      <svg className="w-[18px] h-4 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                      <span className="text-sm text-[#736EAE] font-medium truncate min-w-0" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        {course.code || course.name}
                      </span>
                    </button>
                    {onDeleteCourse && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete course "${course.code || course.name}" and all its assignments?`)) {
                            onDeleteCourse(course.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                        title="Delete Course"
                      >
                        <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>

                  {/* Assignment List for Selected Course */}
                  {selectedCourse === course.id && (
                    <div className="ml-6 mt-2 space-y-2">
                      {/* Course Files (files linked directly to course, not to assignments) */}
                      {(() => {
                        const courseFiles = getFilesForCourse(course.id);
                        return courseFiles.length > 0 ? (
                          <div className="mb-2">
                            {courseFiles.map((file) => {
                              const fileName = file.metadata?.originalName || file.path?.split('/').pop() || 'File';
                              return (
                                <div key={file.id} className="flex items-center gap-2 group mb-1">
                                  <button
                                    onClick={() => onFileClick(file)}
                                    className="flex items-center gap-2 flex-1 min-w-0 text-left hover:bg-gray-50 rounded px-2 py-1 transition-colors"
                                  >
                                    <svg className="w-[14px] h-[18px] text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span className="text-sm text-[#736EAE] font-medium truncate min-w-0" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                      {fileName}
                                    </span>
                                  </button>
                                  {onDeleteFile && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (confirm(`Delete file "${fileName}"?`)) {
                                          onDeleteFile(file.id);
                                        }
                                      }}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                                      title="Delete File"
                                    >
                                      <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : null;
                      })()}

                      {/* Assignments */}
                      {courseAssignments.length > 0 ? (
                        courseAssignments.map((assignment) => {
                          const assignmentFiles = getFilesForAssignment(assignment.id);
                          return (
                            <div key={assignment.id}>
                            <div className="flex items-center gap-2 group">
                              <button
                                onClick={() => onAssignmentSelect(assignment)}
                                className={`flex items-center gap-2 flex-1 min-w-0 text-left hover:bg-gray-50 rounded px-2 py-1 transition-colors ${
                                  selectedAssignment?.id === assignment.id ? 'bg-[#EBEEF5]' : ''
                                }`}
                              >
                                <svg className="w-[14px] h-[18px] text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-sm text-[#736EAE] font-medium truncate" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                  {assignment.title}
                                </span>
                              </button>
                              {onDeleteAssignment && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm(`Delete assignment "${assignment.title}"?`)) {
                                      onDeleteAssignment(assignment.id);
                                    }
                                  }}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                                  title="Delete Assignment"
                                >
                                  <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              )}
                            </div>

                              {/* Files under assignment */}
                              {selectedAssignment?.id === assignment.id && assignmentFiles.length > 0 && (
                                <div className="ml-6 mt-1 space-y-1">
                                  {assignmentFiles.map((file) => {
                                    const fileName = file.metadata?.originalName || file.path?.split('/').pop() || 'File';
                                    return (
                                      <div key={file.id} className="flex items-center gap-2 group">
                                        <button
                                          onClick={() => onFileClick(file)}
                                          className="flex items-center gap-2 flex-1 min-w-0 text-left hover:bg-gray-50 rounded px-2 py-1 transition-colors"
                                        >
                                          <svg className="w-[14px] h-[18px] text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                          </svg>
                                          <span className="text-sm text-[#736EAE] font-medium truncate min-w-0" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                                            {fileName}
                                          </span>
                                        </button>
                                        {onDeleteFile && (
                                          <button
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (confirm(`Delete file "${fileName}"?`)) {
                                                onDeleteFile(file.id);
                                              }
                                            }}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                                            title="Delete File"
                                          >
                                            <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-xs text-[#736EAE] text-center py-2" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                          No assignments in this course
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-sm text-[#736EAE] text-center py-4" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              No courses yet. Create an assignment to get started.
            </div>
          )}
        </div>
      </div>

      {/* Standalone Files Section */}
      {files.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center gap-2 px-3 py-2 rounded-[10px] mb-2">
            <svg className="w-[18px] h-4 text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-sm text-[#736EAE] font-medium" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
              Files
            </span>
          </div>
          <div className="ml-6 space-y-1">
            {files
              .filter(file => !file.assignmentId && !file.courseId)
              .map((file) => {
                const fileName = file.metadata?.originalName || file.path?.split('/').pop() || 'File';
                return (
                  <div key={file.id} className="flex items-center gap-2 group">
                    <button
                      onClick={() => onFileClick(file)}
                      className="flex items-center gap-2 flex-1 min-w-0 text-left hover:bg-gray-50 rounded px-2 py-1 transition-colors"
                    >
                      <svg className="w-[14px] h-[18px] text-[#736EAE]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span className="text-sm text-[#736EAE] font-medium truncate min-w-0" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>
                        {fileName}
                      </span>
                    </button>
                    {onDeleteFile && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete file "${fileName}"?`)) {
                            onDeleteFile(file.id);
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-100 rounded"
                        title="Delete File"
                      >
                        <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

