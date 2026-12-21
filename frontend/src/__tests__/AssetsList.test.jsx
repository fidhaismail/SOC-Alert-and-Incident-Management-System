import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AssetsList from '../pages/AssetsList.jsx';
import { showToast } from '../utils/toast.js';

jest.mock('../api.js', () => ({
  __esModule: true,
  default: { getAssets: jest.fn(), createAsset: jest.fn() },
}));
jest.mock('../contexts/AuthContext.jsx', () => ({ useAuth: jest.fn() }));
jest.mock('../utils/toast.js', () => ({ showToast: jest.fn() }));

const api = require('../api.js').default;
const { useAuth } = require('../contexts/AuthContext.jsx');

const assets = [
  { asset_id: 1, asset_name: 'Web Server', asset_type: 'VM', ip_address: '10.0.0.1', criticality: 'High' },
  { asset_id: 2, asset_name: 'Database', asset_type: 'SQL', ip_address: null, criticality: 'Critical' },
];

function setAnalyst() {
  useAuth.mockReturnValue({
    user: { user_id: 3, role: 'Analyst' },
    requireAuth: jest.fn(() => true),
  });
}

describe('AssetsList page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setAnalyst();
    api.getAssets.mockResolvedValue(assets);
  });

  test('loads assets, filters them, and displays pagination', async () => {
    render(<AssetsList />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    expect(await screen.findByText('Web Server')).toBeInTheDocument();
    expect(screen.getByText('Database')).toBeInTheDocument();
    expect(screen.getByText('Page 1/1')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Search assets'), { target: { value: 'web' } });
    expect(screen.getByText('Web Server')).toBeInTheDocument();
    expect(screen.queryByText('Database')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by criticality'), { target: { value: 'Critical' } });
    expect(screen.getByText('No assets found')).toBeInTheDocument();
  });

  test('Analyst can create an asset and list reloads', async () => {
    api.createAsset.mockResolvedValue({ asset_id: 3 });
    const { container } = render(<AssetsList />);
    await screen.findByText('Web Server');

    fireEvent.change(screen.getByLabelText('Asset name'), { target: { value: '  New Host  ' } });
    fireEvent.change(screen.getByLabelText('Asset type'), { target: { value: 'Server' } });
    fireEvent.change(screen.getByLabelText('IP address'), { target: { value: '10.0.0.5' } });
    fireEvent.change(screen.getByLabelText('Criticality'), { target: { value: 'Medium' } });
    fireEvent.submit(container.querySelector('form'));

    await waitFor(() => expect(api.createAsset).toHaveBeenCalledWith({
      asset_name: 'New Host',
      asset_type: 'Server',
      ip_address: '10.0.0.5',
      criticality: 'Medium',
    }));
    expect(showToast).toHaveBeenCalledWith('Asset created', 'success');
    await waitFor(() => expect(api.getAssets).toHaveBeenCalledTimes(2));
  });

  test('non-Analyst roles do not see asset creation form', async () => {
    useAuth.mockReturnValue({
      user: { user_id: 2, role: 'Manager' },
      requireAuth: jest.fn(() => true),
    });
    render(<AssetsList />);
    await screen.findByText('Web Server');

    expect(screen.queryByLabelText('Asset name')).not.toBeInTheDocument();
  });

  test('shows API load error', async () => {
    api.getAssets.mockRejectedValue(new Error('Assets unavailable'));
    render(<AssetsList />);

    expect(await screen.findByText('Assets unavailable')).toBeInTheDocument();
  });
});
