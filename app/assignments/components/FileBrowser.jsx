'use client';

import { useState, useEffect } from 'react';

export default function FileBrowser({ assignmentId }) {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFiles();
  }, [assignmentId]);

  useEffect(() => {
    const handleFilesUpdated = () => {
      fetchFiles();
    };
    window.addEventListener('filesUpdated', handleFilesUpdated);
    return () => {
      window.removeEventListener('filesUpdated', handleFilesUpdated);
    };
  }, [assignmentId]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const url = assignmentId 
        ? `/api/files?assignmentId=${assignmentId}`
        : '/api/files';
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch files');
      }
      const data = await response.json();
      setFiles(data);
    } catch (err) {
      console.error('Error fetching files:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getFileIcon = (file) => {
    const fileName = file.metadata?.originalName || file.path;
    const extension = fileName.split('.').pop()?.toLowerCase();
    
    switch (extension) {
      case 'pdf':
        return '📄';
      case 'doc':
      case 'docx':
        return '📝';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
        return '🖼️';
      default:
        return '📎';
    }
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const response = await fetch(`/api/files/${fileId}/download`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to download file');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'file';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading file:', error);
      alert(`Failed to download file: ${error.message}`);
    }
  };

  const handlePreview = (fileId) => {
    // Open preview in new tab
    window.open(`/api/files/${fileId}/serve`, '_blank');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Files ({loading ? '...' : files.length})
        </h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded ${viewMode === 'grid' ? 'bg-gray-200 dark:bg-gray-800' : 'hover:bg-gray-100 dark:hover:bg-gray-900'}`}
            title="Grid view"
          >
            ⬜
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded ${viewMode === 'list' ? 'bg-gray-200 dark:bg-gray-800' : 'hover:bg-gray-100 dark:hover:bg-gray-900'}`}
            title="List view"
          >
            ☰
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          Loading files...
        </div>
      ) : error ? (
        <div className="text-center py-8 text-red-500 dark:text-red-400">
          {error}
        </div>
      ) : files.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No files uploaded yet
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {files.map((file) => {
            const fileName = file.metadata?.originalName || file.path.split('/').pop();
            return (
              <div
                key={file.id}
                className="border border-gray-200 dark:border-gray-800 rounded-lg p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors bg-white dark:bg-gray-900"
              >
                <div className="text-center">
                  <div className="text-4xl mb-2">{getFileIcon(file)}</div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate" title={fileName}>
                    {fileName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {formatFileSize(file.metadata?.size)}
                  </p>
                  <div className="mt-2 flex space-x-2 justify-center">
                    <button
                      onClick={() => handlePreview(file.id)}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => handleDownload(file.id, fileName)}
                      className="text-xs text-gray-500 dark:text-gray-400 hover:underline"
                    >
                      Download
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Name
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Size
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Uploaded
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {files.map((file) => {
                const fileName = file.metadata?.originalName || file.path.split('/').pop();
                return (
                  <tr key={file.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xl">{getFileIcon(file)}</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {fileName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      {formatFileSize(file.metadata?.size)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300">
                      {formatDate(file.createdAt)}
                    </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handlePreview(file.id)}
                        className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => handleDownload(file.id, fileName)}
                        className="text-sm text-gray-500 dark:text-gray-400 hover:underline"
                      >
                        Download
                      </button>
                    </div>
                  </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

