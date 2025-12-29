import React, { useState, useEffect } from 'react';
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

function TimeLogs() {
  const [timeLogs, setTimeLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({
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

  const fetchTimeLogs = async () => {
    try {
      const response = await api.get('/timelogs');
      setTimeLogs(response.data);
    } catch (error) {
      toast.error('Error fetching time logs');
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      // Filter tasks based on user role
      if (user?.role === 'employee') {
        setTasks(response.data.filter(t => t.assignedTo?._id === user._id));
      } else {
        setTasks(response.data);
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const handleOpen = (timeLog = null) => {
    if (timeLog) {
      setEditing(timeLog._id);
      setFormData({
        task: timeLog.task?._id || '',
        hoursWorked: timeLog.hoursWorked,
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

  const handleClose = () => {
    setOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (e) => {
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
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving time log');
    }
  };

  const handleDelete = async (id) => {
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

  const canEdit = (timeLog) => {
    return (
      user?.role === 'admin' ||
      user?.role === 'manager' ||
      timeLog.user?._id === user?._id
    );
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
                <TableCell>{timeLog.task?.title || '-'}</TableCell>
                <TableCell>{timeLog.user?.name || '-'}</TableCell>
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
                  {task.title} - {task.project?.projectName}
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
}

export default TimeLogs;

