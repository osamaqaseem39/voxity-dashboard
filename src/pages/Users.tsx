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
import { Add as AddIcon, Edit as EditIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { User, UserRole } from '../types';

interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone: string;
  designation: string;
}

const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    phone: '',
    designation: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'manager') {
      fetchUsers();
    }
  }, [user]);

  const fetchUsers = async (): Promise<void> => {
    try {
      const response = await api.get<User[]>('/users');
      setUsers(response.data);
    } catch (error) {
      toast.error('Error fetching users');
    }
  };

  const handleOpen = (userData: User | null = null): void => {
    if (userData) {
      setEditing(userData._id);
      setFormData({
        name: userData.name,
        email: userData.email,
        password: '',
        role: userData.role,
        phone: userData.phone || '',
        designation: userData.designation || '',
      });
    } else {
      setEditing(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'employee',
        phone: '',
        designation: '',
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
      const submitData: any = { ...formData };
      if (editing && !submitData.password) {
        delete submitData.password;
      }
      if (editing) {
        await api.put(`/users/${editing}`, submitData);
        toast.success('User updated successfully');
      } else {
        await api.post('/auth/register', submitData);
        toast.success('User created successfully');
      }
      fetchUsers();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving user');
    }
  };

  const handleDeactivate = async (id: string): Promise<void> => {
    if (window.confirm('Are you sure you want to deactivate this user?')) {
      try {
        await api.delete(`/users/${id}`);
        toast.success('User deactivated successfully');
        fetchUsers();
      } catch (error) {
        toast.error('Error deactivating user');
      }
    }
  };

  const getRoleColor = (role: UserRole): "error" | "warning" | "default" => {
    const colors: Record<UserRole, "error" | "warning" | "default"> = {
      admin: 'error',
      manager: 'warning',
      employee: 'default',
    };
    return colors[role] || 'default';
  };

  if (user?.role !== 'admin' && user?.role !== 'manager') {
    return (
      <Box>
        <Typography variant="h4">Access Denied</Typography>
        <Typography>You don't have permission to view users.</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Users</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
        >
          Add User
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Designation</TableCell>
              <TableCell>Phone</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u._id}>
                <TableCell>{u.name}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>
                  <Chip
                    label={u.role}
                    color={getRoleColor(u.role)}
                    size="small"
                  />
                </TableCell>
                <TableCell>{u.designation || '-'}</TableCell>
                <TableCell>{u.phone || '-'}</TableCell>
                <TableCell>
                  <Chip
                    label={u.isActive ? 'Active' : 'Inactive'}
                    color={u.isActive ? 'success' : 'default'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => handleOpen(u)}>
                    <EditIcon />
                  </IconButton>
                  {user?.role === 'admin' && u.isActive && (
                    <Button
                      size="small"
                      onClick={() => handleDeactivate(u._id)}
                      color="error"
                    >
                      Deactivate
                    </Button>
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
            {editing ? 'Edit User' : 'Add New User'}
          </DialogTitle>
          <DialogContent>
            <TextField
              margin="dense"
              label="Name"
              fullWidth
              required
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Email"
              type="email"
              fullWidth
              required
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Password"
              type="password"
              fullWidth
              required={!editing}
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              helperText={editing ? 'Leave blank to keep current password' : ''}
              sx={{ mb: 2 }}
            />
            {user?.role === 'admin' && (
              <TextField
                margin="dense"
                label="Role"
                select
                fullWidth
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value as UserRole })
                }
                sx={{ mb: 2 }}
              >
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="manager">Manager</MenuItem>
                <MenuItem value="employee">Employee</MenuItem>
              </TextField>
            )}
            <TextField
              margin="dense"
              label="Designation"
              fullWidth
              value={formData.designation}
              onChange={(e) =>
                setFormData({ ...formData, designation: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Phone"
              fullWidth
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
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

export default Users;


