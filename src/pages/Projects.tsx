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
  Autocomplete,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { Project, Client, User, ProjectStatus } from '../types';

interface ProjectFormData {
  projectName: string;
  description: string;
  client: string;
  projectManager: string;
  teamMembers: string[];
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  budget: string;
}

const Projects: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProjectFormData>({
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

  const fetchProjects = async (): Promise<void> => {
    try {
      const response = await api.get<Project[]>('/projects');
      setProjects(response.data);
    } catch (error) {
      toast.error('Error fetching projects');
    }
  };

  const fetchClients = async (): Promise<void> => {
    try {
      const response = await api.get<Client[]>('/clients');
      setClients(response.data);
    } catch (error) {
      console.error('Error fetching clients:', error);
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

  const handleOpen = (project: Project | null = null): void => {
    if (project) {
      setEditing(project._id);
      const clientId = typeof project.client === 'string' ? project.client : project.client?._id || '';
      const managerId = typeof project.projectManager === 'string' ? project.projectManager : project.projectManager?._id || '';
      const memberIds = project.teamMembers?.map(m => typeof m === 'string' ? m : m._id) || [];
      
      setFormData({
        projectName: project.projectName,
        description: project.description || '',
        client: clientId,
        projectManager: managerId,
        teamMembers: memberIds,
        status: project.status,
        startDate: project.startDate ? project.startDate.split('T')[0] : '',
        endDate: project.endDate ? project.endDate.split('T')[0] : '',
        budget: project.budget?.toString() || '',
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

  const handleClose = (): void => {
    setOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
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
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving project');
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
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

  const getStatusColor = (status: ProjectStatus): "default" | "primary" | "success" | "warning" => {
    const colors: Record<ProjectStatus, "default" | "primary" | "success" | "warning"> = {
      planning: 'default',
      'in-progress': 'primary',
      completed: 'success',
      'on-hold': 'warning',
    };
    return colors[status] || 'default';
  };

  const canEdit = user?.role === 'admin' || user?.role === 'manager';

  const getClientName = (client: Client | string): string => {
    return typeof client === 'string' ? '-' : client?.companyName || '-';
  };

  const getManagerName = (manager: User | string | undefined): string => {
    if (!manager) return '-';
    return typeof manager === 'string' ? '-' : manager?.name || '-';
  };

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
                <TableCell>{getClientName(project.client)}</TableCell>
                <TableCell>{getManagerName(project.projectManager)}</TableCell>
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
                setFormData({ ...formData, status: e.target.value as ProjectStatus })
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
};

export default Projects;


