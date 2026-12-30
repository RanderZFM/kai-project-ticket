export interface UserProfile {
  name: string;
  nik: string;
  email: string;
  phone: string;
}

export const PROFILE_STORAGE_KEY = 'tiketkai_profile_v1';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Fathur Syarif',
  nik: '32************01',
  email: '',
  phone: '',
};

export function loadProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim()
          : DEFAULT_PROFILE.name,
      nik:
        typeof parsed.nik === 'string' && parsed.nik.trim()
          ? parsed.nik.trim()
          : DEFAULT_PROFILE.nik,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or privacy mode errors gracefully
  }
}
