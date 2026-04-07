import { supabase, VPNKey } from './supabase';

/**
 * Generate a random VPN access key in the format ROYAL-XXXXXX
 */
export const generateAccessKey = (): string => {
  const randomPart = Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase();
  return `ROYAL-${randomPart}`;
};

/**
 * Create a new VPN access key in Supabase
 * @param role - 'Member' or 'Owner'
 * @param durationDays - Number of days the key is valid
 * @param email - Optional email of the member
 * @param name - Optional name of the member
 * @returns The created key data or null if error
 */
export const createNewKey = async (
  role: 'Member' | 'Owner',
  durationDays: number,
  email?: string,
  name?: string
): Promise<VPNKey | null> => {
  try {
    const accessKey = generateAccessKey();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + durationDays);

    const { data, error } = await supabase
      .from('vpn_keys')
      .insert([
        {
          access_key: accessKey,
          role,
          duration_days: durationDays,
          is_active: true,
          expiry_date: expiryDate.toISOString(),
          email,
          name,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating key:', error.message);
      return null;
    }

    return data as VPNKey;
  } catch (err) {
    console.error('Unexpected error creating key:', err);
    return null;
  }
};

/**
 * Validate a VPN access key from the database
 * @param inputKey - The access key to validate
 * @returns Object with success status and user data or error message
 */
export const validateKeyFromDB = async (
  inputKey: string
): Promise<{
  success: boolean;
  user?: VPNKey;
  message?: string;
}> => {
  try {
    const { data, error } = await supabase
      .from('vpn_keys')
      .select('*')
      .eq('access_key', inputKey.toUpperCase())
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return {
        success: false,
        message: 'Key មិនត្រឹមត្រូវ ឬ ផុតកំណត់!',
      };
    }

    // Check if key has expired
    if (data.expiry_date) {
      const expiryDate = new Date(data.expiry_date);
      if (expiryDate < new Date()) {
        return {
          success: false,
          message: 'Key ផុតកំណត់រួច!',
        };
      }
    }

    return {
      success: true,
      user: data as VPNKey,
    };
  } catch (err) {
    console.error('Error validating key:', err);
    return {
      success: false,
      message: 'មានបញ្ហាក្នុងការពិនិត្យ Key',
    };
  }
};

/**
 * Get all active VPN keys (for admin panel)
 * @returns Array of VPN keys or empty array if error
 */
export const getAllKeys = async (): Promise<VPNKey[]> => {
  try {
    const { data, error } = await supabase
      .from('vpn_keys')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching keys:', error.message);
      return [];
    }

    return (data || []) as VPNKey[];
  } catch (err) {
    console.error('Unexpected error fetching keys:', err);
    return [];
  }
};

/**
 * Deactivate a VPN key (soft delete)
 * @param accessKey - The access key to deactivate
 * @returns true if successful, false otherwise
 */
export const deactivateKey = async (accessKey: string): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('vpn_keys')
      .update({ is_active: false })
      .eq('access_key', accessKey);

    if (error) {
      console.error('Error deactivating key:', error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Unexpected error deactivating key:', err);
    return false;
  }
};

/**
 * Get key details by access key
 * @param accessKey - The access key to look up
 * @returns VPN key data or null if not found
 */
export const getKeyDetails = async (accessKey: string): Promise<VPNKey | null> => {
  try {
    const { data, error } = await supabase
      .from('vpn_keys')
      .select('*')
      .eq('access_key', accessKey.toUpperCase())
      .single();

    if (error || !data) {
      return null;
    }

    return data as VPNKey;
  } catch (err) {
    console.error('Error fetching key details:', err);
    return null;
  }
};

/**
 * Update key expiry date
 * @param accessKey - The access key to update
 * @param durationDays - New duration in days
 * @returns true if successful, false otherwise
 */
export const renewKey = async (accessKey: string, durationDays: number): Promise<boolean> => {
  try {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + durationDays);

    const { error } = await supabase
      .from('vpn_keys')
      .update({
        expiry_date: expiryDate.toISOString(),
        duration_days: durationDays,
      })
      .eq('access_key', accessKey);

    if (error) {
      console.error('Error renewing key:', error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Unexpected error renewing key:', err);
    return false;
  }
};
