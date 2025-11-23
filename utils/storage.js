// Local storage utilities for development mode persistence

const STORAGE_KEY = 'koalab_assignments';
const STORAGE_FILES_KEY = 'koalab_files';

export const storage = {
  // Assignments
  getAssignments: () => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading assignments from storage:', error);
      return [];
    }
  },

  saveAssignments: (assignments) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
    } catch (error) {
      console.error('Error saving assignments to storage:', error);
    }
  },

  addAssignment: (assignment) => {
    const assignments = storage.getAssignments();
    assignments.unshift(assignment); // Add to beginning
    storage.saveAssignments(assignments);
    return assignments;
  },

  updateAssignment: (id, updates) => {
    const assignments = storage.getAssignments();
    const index = assignments.findIndex(a => a.id === id);
    if (index !== -1) {
      assignments[index] = { ...assignments[index], ...updates };
      storage.saveAssignments(assignments);
    }
    return assignments;
  },

  deleteAssignment: (id) => {
    const assignments = storage.getAssignments();
    const filtered = assignments.filter(a => a.id !== id);
    storage.saveAssignments(filtered);
    return filtered;
  },

  // Files
  getFiles: (assignmentId = null) => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_FILES_KEY);
      const files = data ? JSON.parse(data) : [];
      if (assignmentId) {
        return files.filter(f => f.assignmentId === assignmentId);
      }
      return files;
    } catch (error) {
      console.error('Error reading files from storage:', error);
      return [];
    }
  },

  saveFiles: (files) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(files));
    } catch (error) {
      console.error('Error saving files to storage:', error);
    }
  },

  addFile: (file) => {
    const files = storage.getFiles();
    files.unshift(file);
    storage.saveFiles(files);
    return files;
  },

  deleteFile: (id) => {
    const files = storage.getFiles();
    const filtered = files.filter(f => f.id !== id);
    storage.saveFiles(filtered);
    return filtered;
  },

  // Groups
  getGroups: () => {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem('koalab_groups');
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading groups from storage:', error);
      return [];
    }
  },

  saveGroups: (groups) => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('koalab_groups', JSON.stringify(groups));
    } catch (error) {
      console.error('Error saving groups to storage:', error);
    }
  },

  addGroup: (group) => {
    const groups = storage.getGroups();
    groups.unshift(group); // Add to beginning
    storage.saveGroups(groups);
    return groups;
  },

  updateGroup: (id, updates) => {
    const groups = storage.getGroups();
    const index = groups.findIndex(g => g.id === id);
    if (index !== -1) {
      groups[index] = { ...groups[index], ...updates };
      storage.saveGroups(groups);
    }
    return groups;
  },

  deleteGroup: (id) => {
    const groups = storage.getGroups();
    const filtered = groups.filter(g => g.id !== id);
    storage.saveGroups(filtered);
    return filtered;
  },
};

