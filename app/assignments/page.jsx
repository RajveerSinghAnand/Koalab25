'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import UserMenu from '@/app/components/UserMenu';
import SearchBar from '@/app/components/SearchBar';
import FileLibrarySidebar from './components/FileLibrarySidebar';
import FeatureCards from './components/FeatureCards';
import FileViewer from './components/FileViewer';
import FileSelectionModal from './components/FileSelectionModal';
import CreateAssignmentModal from './components/CreateAssignmentModal';
import UploadFileModal from './components/UploadFileModal';

export default function AssignmentsPage() {
  const router = useRouter();
  const { loggedIn, loading } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null); // 'study-guide', 'extra-practice', 'study-planner'
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [isCreateAssignmentModalOpen, setIsCreateAssignmentModalOpen] = useState(false);
  const [isUploadFileModalOpen, setIsUploadFileModalOpen] = useState(false);
  const [isViewerEnlarged, setIsViewerEnlarged] = useState(false);

  const getAuthHeaders = () => {
    const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    const headers = {};
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return headers;
  };

  const fetchFiles = async () => {
    try {
      const response = await fetch('/api/files', {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched files:', data);
        setFiles(data || []);
      } else if (response.status === 401) {
        console.error('Unauthorized - please log in again');
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Error response:', errorData);
      }
    } catch (err) {
      console.error('Error fetching files:', err);
      setFiles([]);
    }
  };

  const fetchAssignments = async () => {
    try {
      const response = await fetch('/api/assignments', {
        headers: getAuthHeaders(),
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched assignments:', data);
        setAssignments(data || []);
        // Update courses from assignments
        const uniqueCourses = [...new Map(
          data
            .filter(a => a.course)
            .map(a => [a.course.id, a.course])
        ).values()];
        
        // Check if there are assignments without a course
        const assignmentsWithoutCourse = data.filter(a => !a.course);
        if (assignmentsWithoutCourse.length > 0) {
          // Check if "Assignments" course already exists in the courses list
          const assignmentsCourse = uniqueCourses.find(c => c.code === 'Assignments');
          if (!assignmentsCourse) {
            // Create virtual "Assignments" course for display (for existing assignments without course)
            // New assignments will be automatically assigned to the real "Assignments" course
            uniqueCourses.push({
              id: 'assignments-default',
              code: 'Assignments',
              name: 'Assignments',
            });
          }
        }
        
        console.log('Extracted courses:', uniqueCourses);
        setCourses(uniqueCourses);
        // Set first course as selected if available and none selected
        if (uniqueCourses.length > 0 && !selectedCourse) {
          setSelectedCourse(uniqueCourses[0].id);
        }
      } else if (response.status === 401) {
        console.error('Unauthorized - please log in again');
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Error response:', errorData);
      }
    } catch (err) {
      console.error('Error fetching assignments:', err);
      setAssignments([]);
      setCourses([]);
    }
  };

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !loggedIn) {
      router.push('/login');
    }
  }, [loggedIn, loading, router]);

  // Fetch data when logged in
  useEffect(() => {
    if (loggedIn && !loading) {
      fetchFiles();
      fetchAssignments();
    }
  }, [loggedIn, loading]);

  if (loading) {
    return (
      <div className="flex h-screen bg-[#EBEEF5] items-center justify-center">
        <div className="text-[#3B1B5C]">Loading...</div>
      </div>
    );
  }

  if (!loggedIn) {
    return null;
  }

  const handleFeatureClick = (type) => {
    setModalType(type);
    setIsModalOpen(true);
  };

  const handleFileSelected = async (file, dateInfo, type, additionalTopics) => {
    try {
      // Extract dates - dateInfo can be an object { startDate, dueDate } for study-planner or null
      const startDate = dateInfo?.startDate || '';
      const dueDate = dateInfo?.dueDate || '';
      
      // If it's a study guide, extra practice, or study planner, generate it first
      if (type === 'study-guide' || type === 'extra-practice' || type === 'study-planner') {
        setIsModalOpen(false); // Close modal first
        
        let endpoint = '';
        let resultKey = '';
        let fileNameSuffix = '';
        
        if (type === 'study-guide') {
          endpoint = '/api/assignments/study-guide';
          resultKey = 'studyGuide';
          fileNameSuffix = 'Study Guide';
        } else if (type === 'extra-practice') {
          endpoint = '/api/assignments/extra-practice';
          resultKey = 'practiceQuestions';
          fileNameSuffix = 'Extra Practice';
        } else if (type === 'study-planner') {
          endpoint = '/api/assignments/study-plan';
          resultKey = 'studyPlan';
          fileNameSuffix = 'Study Plan';
        }
        
        // Build request body
        const requestBody = {
          fileId: file.id,
          fileUrl: file.url || file.path,
          fileName: file.name,
          assignmentId: selectedAssignment?.id,
        };
        
        // Add type-specific fields
        if (type === 'study-guide' || type === 'extra-practice') {
          requestBody.additionalTopics = additionalTopics || '';
        }
        if (type === 'study-planner') {
          requestBody.startDate = startDate;
          requestBody.dueDate = dueDate;
        }
        
        // Show loading state (you might want to add a loading modal here)
        const generateResponse = await fetch(endpoint, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('accessToken') : ''}`
          },
          body: JSON.stringify(requestBody),
        });

        if (generateResponse.ok) {
          const result = await generateResponse.json();
          const generatedContent = result[resultKey];
          
          // For study-guide, extra-practice, and study-planner, the file is already saved by the API
          if ((type === 'study-guide' || type === 'extra-practice' || type === 'study-planner') && result.file) {
            const newFile = result.file;
            setFiles((prev) => [...prev, newFile]);
            setSelectedFile(newFile);
            // Refresh file library
            fetchFiles();
            alert(`${fileNameSuffix} generated successfully and saved!`);
          } else {
            // For other types, try to save via the files API (if it exists)
            // For now, just show a success message
            alert(`${fileNameSuffix} generated successfully!`);
            console.log(`${fileNameSuffix} content:`, generatedContent);
          }
        } else {
          const errorData = await generateResponse.json();
          alert(`Error generating ${fileNameSuffix}: ${errorData.error || 'Unknown error'}`);
        }
      } else {
        // For other types, just save the file
        const response = await fetch('/api/files', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${typeof window !== 'undefined' ? localStorage.getItem('accessToken') : ''}`
          },
          body: JSON.stringify({
            name: file.name,
            type: file.type,
            url: file.url,
            assignmentId: selectedAssignment?.id,
            startDate: startDate,
            dueDate: dueDate,
            featureType: type,
            additionalTopics: additionalTopics,
          }),
        });

        if (response.ok) {
          const newFile = await response.json();
          setFiles((prev) => [...prev, newFile]);
          setSelectedFile(newFile);
          setIsModalOpen(false);
          // Refresh file library
          fetchFiles();
        }
      }
    } catch (err) {
      console.error('Error processing file:', err);
      alert(`Error: ${err.message || 'Failed to process file'}`);
    }
  };

  const handleFileClick = (file) => {
    setSelectedFile(file);
  };

  const handleCreateAssignment = () => {
    setIsCreateAssignmentModalOpen(true);
  };

  const handleUploadFile = () => {
    setIsUploadFileModalOpen(true);
  };

  const handleAssignmentCreated = async (newAssignment) => {
    console.log('Assignment created:', newAssignment);
    // Refresh assignments and courses
    await fetchAssignments();
    // Select the newly created assignment's course
    if (newAssignment.courseId) {
      setSelectedCourse(newAssignment.courseId);
      setSelectedAssignment(newAssignment);
    } else if (newAssignment.course?.id) {
      setSelectedCourse(newAssignment.course.id);
      setSelectedAssignment(newAssignment);
    }
  };

  const handleFileUploaded = () => {
    fetchFiles();
  };

  const handleDeleteFile = async (fileId) => {
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const response = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        // Remove file from state
        setFiles((prev) => prev.filter(f => f.id !== fileId));
        // Clear selected file if it was deleted
        if (selectedFile?.id === fileId) {
          setSelectedFile(null);
        }
        // Refresh files
        fetchFiles();
      } else {
        const errorData = await response.json();
        alert(`Failed to delete file: ${errorData.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error deleting file:', err);
      alert('Failed to delete file. Please try again.');
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    try {
      const accessToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
      const response = await fetch(`/api/assignments/${assignmentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        // Remove assignment from state
        setAssignments((prev) => prev.filter(a => a.id !== assignmentId));
        // Clear selected assignment if it was deleted
        if (selectedAssignment?.id === assignmentId) {
          setSelectedAssignment(null);
        }
        // Refresh assignments and courses
        await fetchAssignments();
      } else {
        const errorData = await response.json();
        alert(`Failed to delete assignment: ${errorData.error || 'Unknown error'}`);
      }
    } catch (err) {
      console.error('Error deleting assignment:', err);
      alert('Failed to delete assignment. Please try again.');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    try {
      // Get all assignments for this course
      const courseAssignments = assignments.filter(a => a.courseId === courseId);
      
      // Delete all assignments in the course
      const deletePromises = courseAssignments.map(assignment => handleDeleteAssignment(assignment.id));
      await Promise.all(deletePromises);
      
      // Refresh data
      await fetchAssignments();
      
      // Clear selection if the deleted course was selected
      if (selectedCourse === courseId) {
        setSelectedCourse(null);
        setSelectedAssignment(null);
      }
    } catch (err) {
      console.error('Error deleting course:', err);
      alert('Failed to delete course. Please try again.');
    }
  };

  return (
    <div className="flex h-screen bg-[#EBEEF5] overflow-hidden">
      {/* Left Sidebar Navigation */}
      <div className="w-24 flex flex-col items-center justify-center bg-[#EBEEF5] border-r border-[#746FA7]">
        {/* Logo */}
        <div className="mb-auto mt-8">
          <img src="/pixel-art/logo.svg" alt="KoaLab" className="pixel-art" style={{ width: '60px', height: 'auto' }} />
        </div>

        {/* Navigation Icons - Centered */}
        <nav className="flex flex-col gap-6 flex-1 justify-center">
          <button
            onClick={() => router.push('/')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Home"
          >
            <Image src="/icons/home.png" alt="Home" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/home_hover.png" alt="Home" width={56} height={56} className="hidden group-hover:block" />
          </button>

          <button
            onClick={() => router.push('/calendar')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Calendar"
          >
            <Image src="/icons/calender.png" alt="Calendar" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/calender_hover.png" alt="Calendar" width={56} height={56} className="hidden group-hover:block" />
          </button>

          <button
            onClick={() => router.push('/assignments')}
            className="w-14 h-14 flex items-center justify-center rounded-full transition-colors group"
            title="Courses"
          >
            <Image src="/icons/courses.png" alt="Courses" width={44} height={44} className="group-hover:hidden" />
            <Image src="/icons/courses_hover.png" alt="Courses" width={56} height={56} className="hidden group-hover:block" />
          </button>
        </nav>

      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#EBEEF5]">
        {/* Sticky Top Header */}
        <div className="sticky top-0 z-10 bg-[#EBEEF5] px-8 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <h1 className="text-lg text-[#6F5C82] font-normal" style={{ fontFamily: 'var(--font-inter), sans-serif' }}>Assignments</h1>
              
              {/* Search Bar */}
              <SearchBar />
            </div>

            <div className="flex items-center gap-4">
              {/* User Profile Menu */}
              <UserMenu />
            </div>
          </div>

          {/* Sticky Title */}
          <h2 className="text-[48px] font-medium text-[#3B1B5C] leading-[60px]" style={{ fontFamily: 'var(--font-dx-lactos), system-ui, sans-serif' }}>
            Course Manager
          </h2>
        </div>

        {/* Scrollable Content Area */}
        <div className={`flex-1 ${isViewerEnlarged ? 'overflow-hidden' : 'overflow-hidden'} px-8 py-6 relative`}>
          {/* Cloud Decoration - Top Right */}
          <div className="absolute top-0 right-4 z-10 pointer-events-none">
            <img 
              src="/pixel-art/clouds.png" 
              alt="Cloud" 
              className="pixel-art" 
              style={{ width: '250px', height: 'auto' }} 
            />
          </div>
          {/* Cloud Decoration - Bottom Left */}
          <div className="absolute bottom-4 left-0 z-10 pointer-events-none">
            <img 
              src="/pixel-art/clouds.png" 
              alt="Cloud" 
              className="pixel-art" 
              style={{ width: '250px', height: 'auto', transform: 'scaleX(-1)' }} 
            />
          </div>
          <div className={`flex gap-6 h-full relative`}>
            {/* File Library Sidebar */}
            <div className="flex-shrink-0 h-full">
              <FileLibrarySidebar
                files={files}
                assignments={assignments}
                courses={courses}
                selectedCourse={selectedCourse}
                selectedAssignment={selectedAssignment}
                onCourseSelect={setSelectedCourse}
                onAssignmentSelect={setSelectedAssignment}
                onFileClick={handleFileClick}
                onCreateAssignment={handleCreateAssignment}
                onUploadFile={handleUploadFile}
                onDeleteFile={handleDeleteFile}
                onDeleteAssignment={handleDeleteAssignment}
                onDeleteCourse={handleDeleteCourse}
              />
            </div>

            {/* Main Content - Feature Cards and File Viewer */}
            <div className={`flex-1 flex ${isViewerEnlarged ? 'h-full min-h-0' : 'gap-6 h-full'}`}>
              {/* Feature Cards - Hide when viewer is enlarged */}
              {!isViewerEnlarged && (
                <div className="flex-shrink-0">
                  <FeatureCards onFeatureClick={handleFeatureClick} />
                </div>
              )}

              {/* File Viewer */}
              <div className={isViewerEnlarged ? 'flex-1 min-h-0 h-full' : 'flex-1 h-full'}>
                <FileViewer 
                  file={selectedFile} 
                  isEnlarged={isViewerEnlarged}
                  onToggleEnlarge={() => setIsViewerEnlarged(!isViewerEnlarged)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* File Selection Modal */}
      <FileSelectionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        type={modalType}
        onFileSelected={handleFileSelected}
        assignment={selectedAssignment}
        files={files}
        assignments={assignments}
      />

      {/* Create Assignment Modal */}
      <CreateAssignmentModal
        isOpen={isCreateAssignmentModalOpen}
        onClose={() => setIsCreateAssignmentModalOpen(false)}
        onSuccess={handleAssignmentCreated}
      />

      {/* Upload File Modal */}
      <UploadFileModal
        isOpen={isUploadFileModalOpen}
        onClose={() => setIsUploadFileModalOpen(false)}
        onSuccess={handleFileUploaded}
        assignmentId={selectedAssignment?.id}
        courses={courses}
        assignments={assignments}
      />
    </div>
  );
}
