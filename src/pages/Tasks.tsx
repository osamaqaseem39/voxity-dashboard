import React, { useState, useEffect, FormEvent } from 'react';
import {
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Chip,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { Task, Project, User, TaskPriority, TaskStatus } from '../types';

interface TaskFormData {
  title: string;
  description: string;
  project: string;
  assignedTo: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  estimatedHours: string;
}

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    description: '',
    project: '',
    assignedTo: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
    estimatedHours: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchTasks();
    fetchProjects();
    fetchUsers();
  }, []);

  const fetchTasks = async (): Promise<void> => {
    try {
      const response = await api.get<Task[]>('/tasks');
      setTasks(response.data);
    } catch (error) {
      toast.error('Error fetching tasks');
    }
  };

  const fetchProjects = async (): Promise<void> => {
    try {
      const response = await api.get<Project[]>('/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchUsers = async (): Promise<void> => {
    try {
      const response = await api.get<User[]>('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleOpen = (task: Task | null = null): void => {
    if (task) {
      setEditing(task._id);
      const projectId = typeof task.project === 'string' ? task.project : task.project?._id || '';
      const assignedId = typeof task.assignedTo === 'string' ? task.assignedTo : task.assignedTo?._id || '';
      
      setFormData({
        title: task.title,
        description: task.description || '',
        project: projectId,
        assignedTo: assignedId,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
        estimatedHours: task.estimatedHours?.toString() || '',
      });
    } else {
      setEditing(null);
      setFormData({
        title: '',
        description: '',
        project: '',
        assignedTo: '',
        priority: 'medium',
        status: 'todo',
        dueDate: '',
        estimatedHours: '',
      });
    }
    setOpen(true);
  };

  const handleClose = (): void => {
    setOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    try {
      const submitData = {
        ...formData,
        estimatedHours: formData.estimatedHours
          ? parseFloat(formData.estimatedHours)
          : undefined,
      };
      if (editing) {
        await api.put(`/tasks/${editing}`, submitData);
        toast.success('Task updated successfully');
      } else {
        await api.post('/tasks', submitData);
        toast.success('Task created successfully');
      }
      fetchTasks();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving task');
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await api.delete(`/tasks/${id}`);
        toast.success('Task deleted successfully');
        fetchTasks();
      } catch (error) {
        toast.error('Error deleting task');
      }
    }
  };

  const getPriorityColor = (priority: TaskPriority): "default" | "warning" | "error" => {
    const colors: Record<TaskPriority, "default" | "warning" | "error"> = {
      low: 'default',
      medium: 'warning',
      high: 'error',
    };
    return colors[priority] || 'default';
  };

  const getStatusColor = (status: TaskStatus): "default" | "primary" | "warning" | "success" => {
    const colors: Record<TaskStatus, "default" | "primary" | "warning" | "success"> = {
      todo: 'default',
      'in-progress': 'primary',
      review: 'warning',
      done: 'success',
    };
    return colors[status] || 'default';
  };

  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  const getProjectName = (project: Project | string): string => {
    return typeof project === 'string' ? '-' : project?.projectName || '-';
  };

  const getAssignedName = (assigned: User | string | undefined): string => {
    if (!assigned) return '-';
    return typeof assigned === 'string' ? '-' : assigned?.name || '-';
  };

  const isAssignedToUser = (task: Task): boolean => {
    if (!user) return false;
    if (typeof task.assignedTo === 'string') {
      return task.assignedTo === user._id;
    }
    return task.assignedTo?._id === user._id;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Tasks</Typography>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpen()}
          >
            Add Task
          </Button>
        )}
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Project</TableCell>
              <TableCell>Assigned To</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Due Date</TableCell>
              {(canEdit || user?.role === 'employee') && (
                <TableCell>Actions</TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {tasks.map((task) => (
              <TableRow key={task._id}>
                <TableCell>{task.title}</TableCell>
                <TableCell>{getProjectName(task.project)}</TableCell>
                <TableCell>{getAssignedName(task.assignedTo)}</TableCell>
                <TableCell>
                  <Chip
                    label={task.priority}
                    color={getPriorityColor(task.priority)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Chip
                    label={task.status}
                    color={getStatusColor(task.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : '-'}
                </TableCell>
                {(canEdit || (user?.role === 'employee' && isAssignedToUser(task))) && (
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => handleOpen(task)}
                    >
                      <EditIcon />
                    </IconButton>
                    {canEdit && (
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(task._id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            {editing ? 'Edit Task' : 'Add New Task'}
          </DialogTitle>
          <DialogContent>
            <TextField
              margin="dense"
              label="Title"
              fullWidth
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            {canEdit && (
              <>
                <TextField
                  margin="dense"
                  label="Project"
                  select
                  fullWidth
                  required
                  value={formData.project}
                  onChange={(e) =>
                    setFormData({ ...formData, project: e.target.value })
                  }
                  sx={{ mb: 2 }}
                >
                  {projects.map((project) => (
                    <MenuItem key={project._id} value={project._id}>
                      {project.projectName}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  margin="dense"
                  label="Assigned To"
                  select
                  fullWidth
                  value={formData.assignedTo}
                  onChange={(e) =>
                    setFormData({ ...formData, assignedTo: e.target.value })
                  }
                  sx={{ mb: 2 }}
                >
                  <MenuItem value="">Unassigned</MenuItem>
                  {users.map((u) => (
                    <MenuItem key={u._id} value={u._id}>
                      {u.name}
                    </MenuItem>
                  ))}
                </TextField>
              </>
            )}
            <TextField
              margin="dense"
              label="Priority"
              select
              fullWidth
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value as TaskPriority })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </TextField>
            <TextField
              margin="dense"
              label="Status"
              select
              fullWidth
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as TaskStatus })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="todo">Todo</MenuItem>
              <MenuItem value="in-progress">In Progress</MenuItem>
              <MenuItem value="review">Review</MenuItem>
              <MenuItem value="done">Done</MenuItem>
            </TextField>
            <TextField
              margin="dense"
              label="Due Date"
              type="date"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={formData.dueDate}
              onChange={(e) =>
                setFormData({ ...formData, dueDate: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            {canEdit && (
              <TextField
                margin="dense"
                label="Estimated Hours"
                type="number"
                fullWidth
                value={formData.estimatedHours}
                onChange={(e) =>
                  setFormData({ ...formData, estimatedHours: e.target.value })
                }
              />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editing ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Tasks;


