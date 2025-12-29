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
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { TimeLog, Task } from '../types';

interface TimeLogFormData {
  task: string;
  hoursWorked: string;
  workDate: string;
  description: string;
}

const TimeLogs: React.FC = () => {
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<TimeLogFormData>({
    task: '',
    hoursWorked: '',
    workDate: new Date().toISOString().split('T')[0],
    description: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchTimeLogs();
    fetchTasks();
  }, []);

  const fetchTimeLogs = async (): Promise<void> => {
    try {
      const response = await api.get<TimeLog[]>('/timelogs');
      setTimeLogs(response.data);
    } catch (error) {
      toast.error('Error fetching time logs');
    }
  };

  const fetchTasks = async (): Promise<void> => {
    try {
      const response = await api.get<Task[]>('/tasks');
      // Filter tasks based on user role
      if (user?.role === 'employee') {
        setTasks(response.data.filter(t => {
          const assignedId = typeof t.assignedTo === 'string' ? t.assignedTo : t.assignedTo?._id;
          return assignedId === user._id;
        }));
      } else {
        setTasks(response.data);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const handleOpen = (timeLog: TimeLog | null = null): void => {
    if (timeLog) {
      setEditing(timeLog._id);
      const taskId = typeof timeLog.task === 'string' ? timeLog.task : timeLog.task?._id || '';
      
      setFormData({
        task: taskId,
        hoursWorked: timeLog.hoursWorked.toString(),
        workDate: timeLog.workDate ? timeLog.workDate.split('T')[0] : '',
        description: timeLog.description || '',
      });
    } else {
      setEditing(null);
      setFormData({
        task: '',
        hoursWorked: '',
        workDate: new Date().toISOString().split('T')[0],
        description: '',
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
        hoursWorked: parseFloat(formData.hoursWorked),
      };
      if (editing) {
        await api.put(`/timelogs/${editing}`, submitData);
        toast.success('Time log updated successfully');
      } else {
        await api.post('/timelogs', submitData);
        toast.success('Time log created successfully');
      }
      fetchTimeLogs();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving time log');
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    if (window.confirm('Are you sure you want to delete this time log?')) {
      try {
        await api.delete(`/timelogs/${id}`);
        toast.success('Time log deleted successfully');
        fetchTimeLogs();
      } catch (error) {
        toast.error('Error deleting time log');
      }
    }
  };

  const canEdit = (timeLog: TimeLog): boolean => {
    if (!user) return false;
    if (user.role === 'admin' || user.role === 'manager') return true;
    const userId = typeof timeLog.user === 'string' ? timeLog.user : timeLog.user?._id;
    return userId === user._id;
  };

  const getTaskTitle = (task: Task | string): string => {
    return typeof task === 'string' ? '-' : task?.title || '-';
  };

  const getProjectName = (task: Task | string): string => {
    if (typeof task === 'string') return '-';
    const project = task.project;
    return typeof project === 'string' ? '-' : project?.projectName || '-';
  };

  const getUserName = (userData: any): string => {
    return typeof userData === 'string' ? '-' : userData?.name || '-';
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Time Logs</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
        >
          Add Time Log
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Task</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Hours Worked</TableCell>
              <TableCell>Work Date</TableCell>
              <TableCell>Description</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {timeLogs.map((timeLog) => (
              <TableRow key={timeLog._id}>
                <TableCell>{getTaskTitle(timeLog.task)}</TableCell>
                <TableCell>{getUserName(timeLog.user)}</TableCell>
                <TableCell>{timeLog.hoursWorked}</TableCell>
                <TableCell>
                  {new Date(timeLog.workDate).toLocaleDateString()}
                </TableCell>
                <TableCell>{timeLog.description || '-'}</TableCell>
                <TableCell>
                  {canEdit(timeLog) && (
                    <>
                      <IconButton
                        size="small"
                        onClick={() => handleOpen(timeLog)}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(timeLog._id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            {editing ? 'Edit Time Log' : 'Add New Time Log'}
          </DialogTitle>
          <DialogContent>
            <TextField
              margin="dense"
              label="Task"
              select
              fullWidth
              required
              value={formData.task}
              onChange={(e) =>
                setFormData({ ...formData, task: e.target.value })
              }
              sx={{ mb: 2 }}
            >
              {tasks.map((task) => (
                <MenuItem key={task._id} value={task._id}>
                  {task.title} - {getProjectName(task)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              margin="dense"
              label="Hours Worked"
              type="number"
              fullWidth
              required
              inputProps={{ min: 0, step: 0.25 }}
              value={formData.hoursWorked}
              onChange={(e) =>
                setFormData({ ...formData, hoursWorked: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Work Date"
              type="date"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={formData.workDate}
              onChange={(e) =>
                setFormData({ ...formData, workDate: e.target.value })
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
            />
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

export default TimeLogs;


