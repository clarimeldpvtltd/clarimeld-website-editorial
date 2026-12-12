type ReadOnlyTool = {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, never>; additionalProperties: false };
  annotations: { readOnlyHint: true };
  execute: () => Promise<unknown>;
};

type ModelContext = Partial<EventTarget> & {
  registerTool?: (tool: ReadOnlyTool) => void | Promise<void>;
};

const site = 'https://clarimeld.com';
const products = [
  { name: 'PM OS', status: 'In development', url: site + '/pm-os.html' },
  { name: 'Writer OS', status: 'Vision', url: site + '/writer-os.html' },
  { name: 'Public OS', status: 'Vision', url: site + '/public-os.html' },
  { name: 'Suite', status: 'Vision', url: site + '/suite.html' },
];

export function initWebMcp(): void {
  const documentContext = (document as Document & { modelContext?: ModelContext }).modelContext;
  const navigatorContext = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
  const context = typeof documentContext?.registerTool === 'function' ? documentContext : navigatorContext;
  if (typeof context?.registerTool !== 'function') return;

  const contact = document.querySelector<HTMLFormElement>('form[toolname="prepare_contact_message"]');
  const submit = contact?.querySelector<HTMLButtonElement>('button[type=submit]');
  if (contact && submit) {
    let reviewingDraft = false;
    const onToolActivated = (event: Event): void => {
      if (!('toolName' in event) || event.toolName !== 'prepare_contact_message') return;
      const consent = contact.querySelector<HTMLInputElement>('input[name=consent]');
      if (consent) {
        consent.checked = false;
        consent.setCustomValidity('');
      }
      const honeypot = contact.querySelector<HTMLInputElement>('input[name=website]');
      if (honeypot) honeypot.value = '';
      reviewingDraft = true;
    };
    const target = documentContext && 'ontoolactivated' in documentContext ? documentContext : window;
    target.addEventListener?.('toolactivated', onToolActivated);
    target.addEventListener?.('toolcancel', event => {
      if (!reviewingDraft || !('toolName' in event) || event.toolName !== 'prepare_contact_message') return;
      reviewingDraft = false;
    });
    submit.addEventListener('click', event => {
      if (reviewingDraft && contact.matches(':invalid')) {
        event.preventDefault();
        contact.reportValidity();
      }
    });
    contact.addEventListener('reset', () => { reviewingDraft = false; });
    contact.addEventListener('submit', () => { reviewingDraft = false; });
  }

  const inputSchema = { type: 'object', properties: {}, additionalProperties: false } as const;
  const annotations = { readOnlyHint: true } as const;
  const tools: ReadOnlyTool[] = [
    {
      name: 'get_products',
      description: 'Get the names, public URLs, and development status of Clarimeld products.',
      inputSchema,
      annotations,
      execute: async () => ({ products: products.map(product => ({ ...product })) }),
    },
    {
      name: 'get_contact_info',
      description: 'Get the public Clarimeld email address and contact form URL.',
      inputSchema,
      annotations,
      execute: async () => ({ email: 'info@clarimeld.com', contactUrl: site + '/#contact' }),
    },
  ];

  for (const tool of tools) {
    try {
      void Promise.resolve(context.registerTool(tool)).catch(() => {});
    } catch {
      // Registration is optional and browser versions can reject individual tools.
    }
  }
}
