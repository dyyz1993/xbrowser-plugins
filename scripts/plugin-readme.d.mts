export function checkReadme(
  dir: string,
  pkg: {
    description: string;
    xbrowser: { slug: string; permissions?: string[]; requiresLogin?: boolean };
  },
  docs: Array<{
    name: string;
    description: string;
    loginRequired?: 'none' | 'optional' | 'required';
    parameters?: Array<{ name: string; required?: boolean }>;
  }>,
  write: boolean,
): void;
