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
import { Invoice, Client, Project, InvoiceStatus } from '../types';

interface InvoiceFormData {
  client: string;
  project: string;
  amount: string;
  status: InvoiceStatus;
  dueDate: string;
}

const Invoices: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [open, setOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [formData, setFormData] = useState<InvoiceFormData>({
    client: '',
    project: '',
    amount: '',
    status: 'pending',
    dueDate: '',
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'manager') {
      fetchInvoices();
      fetchClients();
      fetchProjects();
    }
  }, [user]);

  const fetchInvoices = async (): Promise<void> => {
    try {
      const response = await api.get<Invoice[]>('/invoices');
      setInvoices(response.data);
    } catch (error) {
      toast.error('Error fetching invoices');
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

  const fetchProjects = async (): Promise<void> => {
    try {
      const response = await api.get<Project[]>('/projects');
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const handleOpen = (invoice: Invoice | null = null): void => {
    if (invoice) {
      setEditing(invoice._id);
      const clientId = typeof invoice.client === 'string' ? invoice.client : invoice.client?._id || '';
      const projectId = typeof invoice.project === 'string' ? invoice.project : invoice.project?._id || '';
      
      setFormData({
        client: clientId,
        project: projectId,
        amount: invoice.amount.toString(),
        status: invoice.status,
        dueDate: invoice.dueDate ? invoice.dueDate.split('T')[0] : '',
      });
    } else {
      setEditing(null);
      setFormData({
        client: '',
        project: '',
        amount: '',
        status: 'pending',
        dueDate: '',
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
        amount: parseFloat(formData.amount),
      };
      if (editing) {
        await api.put(`/invoices/${editing}`, submitData);
        toast.success('Invoice updated successfully');
      } else {
        await api.post('/invoices', submitData);
        toast.success('Invoice created successfully');
      }
      fetchInvoices();
      handleClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error saving invoice');
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
      try {
        await api.delete(`/invoices/${id}`);
        toast.success('Invoice deleted successfully');
        fetchInvoices();
      } catch (error) {
        toast.error('Error deleting invoice');
      }
    }
  };

  const getStatusColor = (status: InvoiceStatus): "warning" | "success" | "error" => {
    const colors: Record<InvoiceStatus, "warning" | "success" | "error"> = {
      pending: 'warning',
      paid: 'success',
      overdue: 'error',
    };
    return colors[status] || 'default';
  };

  const getClientName = (client: Client | string): string => {
    return typeof client === 'string' ? '-' : client?.companyName || '-';
  };

  const getProjectName = (project: Project | string | undefined): string => {
    if (!project) return '-';
    return typeof project === 'string' ? '-' : project?.projectName || '-';
  };

  if (user?.role !== 'admin' && user?.role !== 'manager') {
    return (
      <Box>
        <Typography variant="h4">Access Denied</Typography>
        <Typography>You don't have permission to view invoices.</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Invoices</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpen()}
        >
          Add Invoice
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Invoice Number</TableCell>
              <TableCell>Client</TableCell>
              <TableCell>Project</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Due Date</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice._id}>
                <TableCell>{invoice.invoiceNumber}</TableCell>
                <TableCell>{getClientName(invoice.client)}</TableCell>
                <TableCell>{getProjectName(invoice.project)}</TableCell>
                <TableCell>${invoice.amount?.toFixed(2)}</TableCell>
                <TableCell>
                  <Chip
                    label={invoice.status}
                    color={getStatusColor(invoice.status)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {invoice.dueDate
                    ? new Date(invoice.dueDate).toLocaleDateString()
                    : '-'}
                </TableCell>
                <TableCell>
                  <IconButton
                    size="small"
                    onClick={() => handleOpen(invoice)}
                  >
                    <EditIcon />
                  </IconButton>
                  {user?.role === 'admin' && (
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(invoice._id)}
                    >
                      <DeleteIcon />
                    </IconButton>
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
            {editing ? 'Edit Invoice' : 'Add New Invoice'}
          </DialogTitle>
          <DialogContent>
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
              label="Project"
              select
              fullWidth
              value={formData.project}
              onChange={(e) =>
                setFormData({ ...formData, project: e.target.value })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="">None</MenuItem>
              {projects
                .filter((p) => {
                  const clientId = typeof p.client === 'string' ? p.client : p.client?._id;
                  return clientId === formData.client;
                })
                .map((project) => (
                  <MenuItem key={project._id} value={project._id}>
                    {project.projectName}
                  </MenuItem>
                ))}
            </TextField>
            <TextField
              margin="dense"
              label="Amount"
              type="number"
              fullWidth
              required
              inputProps={{ min: 0, step: 0.01 }}
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              sx={{ mb: 2 }}
            />
            <TextField
              margin="dense"
              label="Status"
              select
              fullWidth
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value as InvoiceStatus })
              }
              sx={{ mb: 2 }}
            >
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="paid">Paid</MenuItem>
              <MenuItem value="overdue">Overdue</MenuItem>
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

export default Invoices;


