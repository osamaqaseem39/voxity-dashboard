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
  Chip,
  Autocomplete,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({
    projectName: '',
    description: '',
    client: '',
    projectManager: '',
    teamMembers: [],
    status: 'planning',
    startDate: '',
    endDate: '',
    budget: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchProjects();
    fetchClients();
    fetchUsers();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await api.get('/projects');
      setProjects(response.data);
    } catch (error) {
      toast.error('Error fetching projects');
    }
  };

  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      setClients(response.data);
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleOpen = (project = null) => {
    if (project) {
      setEditing(project._id);
      setFormData({
        ...project,
        client: project.client?._id || '',
        projectManager: project.projectManager?._id || '',
        teamMembers: project.teamMembers?.map(m => m._id) || [],
        startDate: project.startDate ? project.startDate.split('T')[0] : '',
        endDate: project.endDate ? project.endDate.split('T')[0] : '',
      });
    } else {
      setEditing(null);
      setFormData({
        projectName: '',
        description: '',
        client: '',
        projectManager: '',
        teamMembers: [],
        status: 'planning',
        startDate: '',
        endDate: '',
        budget: '',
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
        budget: formData.budget ? parseFloat(formData.budget) : undefined,
      };
      if (editing) {
        await api.put(`/projects/${editing}`, submitData);
        toast.success('Project updated successfully');
      } else {
        await api.post('/projects', submitData);
        toast.success('Project created successfully');
      }
      fetchProjects();
      handleClose();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving project');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this project?')) {
      try {
        await api.delete(`/projects/${id}`);
        toast.success('Project deleted successfully');
        fetchProjects();
      } catch (error) {
        toast.error('Error deleting project');
      }
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      planning: 'default',
      'in-progress': 'primary',
      completed: 'success',
      'on-hold': 'warning',
    };
    return colors[status] || 'default';
  };

  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Projects</Typography>
        {canEdit && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpen()}
          >
            Add Project
          </Button>
        )}
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Project Name</TableCell>
              <TableCell>Client</TableCell>
              <TableCell>Manager</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Start Date</TableCell>
              <TableCell>End Date</TableCell>
              {canEdit && <TableCell>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project._id}>
                <TableCell>{project.projectName}</TableCell>
                <TableCell>{project.client?.companyName || '-'}</TableCell>
                <TableCell>{project.projectManager?.name || '-'}</TableCell>
                <TableCell>
                  <Chip
                    label={project.status}
                    color={getStatusColor(project.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {project.startDate
                    ? new Date(project.startDate).toLocaleDateString()
                    : '-'}
                </TableCell>
                <TableCell>
                  {project.endDate
                    ? new Date(project.endDate).toLocaleDateString()
                    : '-'}
                </TableCell>
                {canEdit && (
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => handleOpen(project)}
                    >
                      <EditIcon />
                    </IconButton>
                    {user?.role === 'admin' && (
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(project._id)}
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

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <form onSubmit={handleSubmit}>
          <DialogTitle>
            {editing ? 'Edit Project' : 'Add New Project'}
          </DialogTitle>
          <DialogContent>
            <TextField
              margin="dense"
              label="Project Name"
              fullWidth
              required
              value={formData.projectName}
              onChange={(e) =>
                setFormData({ ...formData, projectName: e.target.value })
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
            <TextField
              margin="dense"
              label="Client"
              select
              fullWidth
              required
              value={formData.client}
              onChange={(e) =>
                setFormData({ ...formData, client: e.target.value })
              }
              sx={{ mb: 2 }}
            >
              {clients.map((client) => (
                <MenuItem key={client._id} value={client._id}>
                  {client.companyName}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              margin="dense"
              label="Project Manager"
              select
              fullWidth
              value={formData.projectManager}
              onChange={(e) =>
                setFormData({ ...formData, projectManager: e.target.value })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="">None</MenuItem>
              {users.map((u) => (
                <MenuItem key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </MenuItem>
              ))}
            </TextField>
            <Autocomplete
              multiple
              options={users}
              getOptionLabel={(option) => `${option.name} (${option.role})`}
              value={users.filter((u) => formData.teamMembers.includes(u._id))}
              onChange={(e, newValue) =>
                setFormData({
                  ...formData,
                  teamMembers: newValue.map((v) => v._id),
                })
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  margin="dense"
                  label="Team Members"
                  sx={{ mb: 2 }}
                />
              )}
            />
            <TextField
              margin="dense"
              label="Status"
              select
              fullWidth
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="planning">Planning</MenuItem>
              <MenuItem value="in-progress">In Progress</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="on-hold">On Hold</MenuItem>
            </TextField>
            <TextField
              margin="dense"
              label="Start Date"
              type="date"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={formData.startDate}
              onChange={(e) =>
                setFormData({ ...formData, startDate: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="End Date"
              type="date"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={formData.endDate}
              onChange={(e) =>
                setFormData({ ...formData, endDate: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Budget"
              type="number"
              fullWidth
              value={formData.budget}
              onChange={(e) =>
                setFormData({ ...formData, budget: e.target.value })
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

export default Projects;

