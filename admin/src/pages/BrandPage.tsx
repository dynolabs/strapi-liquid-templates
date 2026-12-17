import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from 'react-query';

import {
  Box,
  Button,
  Field,
  Flex,
  Grid,
  IconButton,
  Loader,
  Main,
  NumberInput,
  SingleSelect,
  SingleSelectOption,
  Textarea,
  TextInput,
  Typography,
} from '@strapi/design-system';
import { Check, Duplicate } from '@strapi/icons';
import {
  BackButton,
  type FetchError,
  Layouts,
  useAPIErrorHandler,
  useClipboard,
  useFetchClient,
  useNotification,
  useRBAC,
} from '@strapi/strapi/admin';

import { PreviewFrame } from '../components/PreviewFrame';
import { SideNavBar } from '../components/SideNavBar';
import { useMessage } from '../hooks/useMessage';
import { PERMISSIONS } from '../permissions';
import { PLUGIN_ID } from '../pluginId';
import { DEFAULT_DESIGN, libraryUrl, type TBrand, type TLibraryDesign } from '../utils/library';

const HEX = /^#[0-9a-fA-F]{6}$/;
const BRAND_VARIABLES = [
  'name',
  'color',
  'buttonTextColor',
  'colorSoft',
  'colorLight',
  'colorDark',
  'logoUrl',
  'logoOnDarkUrl',
  'logoHeight',
  'websiteUrl',
  'supportEmail',
  'address',
];
/** One row in the variables list: copies the variable, ready to paste into a template */
const VariableRow = ({ name }: { name: string }) => {
  const getMessage = useMessage();
  const { copy } = useClipboard();
  const { toggleNotification } = useNotification();
  const [copied, setCopied] = useState(false);
  const variable = `{{ BRAND.${name} }}`;

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const onCopy = async () => {
    if (await copy(variable)) setCopied(true);
    else toggleNotification({ type: 'warning', message: getMessage('brand.variables.copyFailed') });
  };

  return (
    <Flex
      tag="li"
      justifyContent="space-between"
      gap={3}
      paddingTop={2}
      paddingBottom={2}
      style={{ borderTop: '1px solid var(--strapi-neutral150, #eaeaef)' }}
    >
      <Flex direction="column" alignItems="flex-start" gap={1} style={{ minWidth: 0 }}>
        <Box
          tag="code"
          background="neutral100"
          hasRadius
          paddingLeft={2}
          paddingRight={2}
          paddingTop={1}
          paddingBottom={1}
          style={{ fontFamily: 'monospace', fontSize: 13, userSelect: 'all' }}
        >
          {variable}
        </Box>
        <Typography variant="pi" textColor="neutral600">
          {getMessage(`brand.variable.${name}`)}
        </Typography>
      </Flex>
      <IconButton
        label={getMessage(copied ? 'brand.variables.copied' : 'brand.variables.copy', {
          variable,
        })}
        variant="ghost"
        onClick={onCopy}
      >
        {copied ? <Check /> : <Duplicate />}
      </IconButton>
    </Flex>
  );
};

const URL_PATTERN = /^https?:\/\/[^\s"'<>]+$/i;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** How long typing pauses before the preview re-renders */
const PREVIEW_DELAY = 350;

const validate = (values: TBrand) => {
  const errors: Partial<Record<keyof TBrand, string>> = {};
  if (!HEX.test(values.color)) errors.color = 'brand.error.color';
  if (values.logoUrl && !URL_PATTERN.test(values.logoUrl)) errors.logoUrl = 'brand.error.url';
  if (values.logoOnDarkUrl && !URL_PATTERN.test(values.logoOnDarkUrl))
    errors.logoOnDarkUrl = 'brand.error.url';
  if (values.websiteUrl && !URL_PATTERN.test(values.websiteUrl))
    errors.websiteUrl = 'brand.error.url';
  if (values.supportEmail && !EMAIL.test(values.supportEmail))
    errors.supportEmail = 'brand.error.email';
  if (!(values.logoHeight >= 16 && values.logoHeight <= 120))
    errors.logoHeight = 'brand.error.logoHeight';
  return errors;
};

const BrandPage = () => {
  const getMessage = useMessage();
  const queryClient = useQueryClient();
  const { get, post, put } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatAPIError } = useAPIErrorHandler();
  const {
    allowedActions: { canUpdate },
  } = useRBAC({ update: PERMISSIONS.update });

  const brand = useQuery(['liquid-brand'], async () => {
    const { data } = await get<{ data: TBrand }>(`/${PLUGIN_ID}/brand`);
    return data.data;
  });
  const library = useQuery(['liquid-library'], async () => {
    const { data } = await get<{ data: { designs: TLibraryDesign[] } }>(libraryUrl());
    return data.data;
  });
  const designs = library.data?.designs ?? [];

  const [values, setValues] = useState<TBrand | null>(null);
  useEffect(() => {
    if (brand.data) setValues(brand.data);
  }, [brand.data]);

  const errors = values ? validate(values) : {};
  const hasErrors = Object.keys(errors).length > 0;

  // The preview shows the form as it is, unsaved changes included. It waits for a
  // pause in typing, and keeps the last good render while a value is invalid.
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [draft, setDraft] = useState<TBrand | null>(null);
  useEffect(() => {
    if (!values || hasErrors) return undefined;
    const timer = setTimeout(() => setDraft(values), PREVIEW_DELAY);
    return () => clearTimeout(timer);
  }, [values, hasErrors]);

  const preview = useQuery(
    ['liquid-brand-preview', design, JSON.stringify(draft)],
    async () => {
      const { data } = await post<{ html: string }>(libraryUrl('/welcome/preview'), {
        design,
        brand: draft,
      });
      return data.html;
    },
    { enabled: Boolean(draft), keepPreviousData: true }
  );

  const save = useMutation(
    async () => {
      const { data } = await put<{ data: TBrand }>(`/${PLUGIN_ID}/brand`, values);
      return data.data;
    },
    {
      onSuccess: (saved) => {
        queryClient.setQueryData(['liquid-brand'], saved);
        toggleNotification({ type: 'success', message: getMessage('brand.saved') });
      },
      onError: (error) =>
        toggleNotification({ type: 'danger', message: formatAPIError(error as FetchError) }),
    }
  );

  const set =
    (key: keyof TBrand) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((current) => (current ? { ...current, [key]: event.target.value } : current));

  const field = (key: keyof TBrand, hint?: string) => ({
    name: key,
    error: errors[key] ? getMessage(errors[key] as string) : undefined,
    hint: hint ? getMessage(hint) : undefined,
  });

  return (
    <Main>
      <Layouts.Root sideNav={<SideNavBar />}>
        <Layouts.Header
          id="title"
          title={getMessage('brand.title')}
          subtitle={getMessage('brand.subtitle')}
          navigationAction={<BackButton disabled={false} />}
          primaryAction={
            canUpdate && (
              <Button
                startIcon={<Check />}
                onClick={() => save.mutate()}
                loading={save.isLoading}
                disabled={!values || hasErrors}
              >
                {getMessage('label.save')}
              </Button>
            )
          }
        />
        <Layouts.Content>
          {!values ? (
            <Loader />
          ) : (
            <Grid.Root gap={6}>
              <Grid.Item col={5} s={12} direction="column" alignItems="stretch">
                <Box background="neutral0" hasRadius shadow="tableShadow" padding={6}>
                  <Flex direction="column" alignItems="stretch" gap={5}>
                    <Field.Root {...field('name', 'brand.name.hint')} required>
                      <Field.Label>{getMessage('brand.name')}</Field.Label>
                      <TextInput value={values.name} onChange={set('name')} disabled={!canUpdate} />
                      <Field.Hint />
                    </Field.Root>

                    <Field.Root {...field('color', 'brand.color.hint')} required>
                      <Field.Label>{getMessage('brand.color')}</Field.Label>
                      <Flex gap={2}>
                        <input
                          type="color"
                          aria-label={getMessage('brand.color')}
                          value={HEX.test(values.color) ? values.color : '#3a4bd8'}
                          onChange={set('color')}
                          disabled={!canUpdate}
                          style={{
                            width: 40,
                            height: 40,
                            padding: 0,
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                          }}
                        />
                        <Box flex="1">
                          <TextInput
                            value={values.color}
                            onChange={set('color')}
                            disabled={!canUpdate}
                          />
                        </Box>
                      </Flex>
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>

                    <Field.Root {...field('logoUrl', 'brand.logoUrl.hint')}>
                      <Field.Label>{getMessage('brand.logoUrl')}</Field.Label>
                      <TextInput
                        placeholder="https://"
                        value={values.logoUrl}
                        onChange={set('logoUrl')}
                        disabled={!canUpdate}
                      />
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>

                    <Field.Root {...field('logoOnDarkUrl', 'brand.logoOnDarkUrl.hint')}>
                      <Field.Label>{getMessage('brand.logoOnDarkUrl')}</Field.Label>
                      <TextInput
                        placeholder="https://"
                        value={values.logoOnDarkUrl}
                        onChange={set('logoOnDarkUrl')}
                        disabled={!canUpdate}
                      />
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>

                    <Field.Root {...field('logoHeight')}>
                      <Field.Label>{getMessage('brand.logoHeight')}</Field.Label>
                      <NumberInput
                        value={values.logoHeight}
                        onValueChange={(value?: number) =>
                          setValues((current) =>
                            current ? { ...current, logoHeight: value ?? 32 } : current
                          )
                        }
                        disabled={!canUpdate}
                      />
                      <Field.Error />
                    </Field.Root>

                    <Field.Root {...field('websiteUrl')}>
                      <Field.Label>{getMessage('brand.websiteUrl')}</Field.Label>
                      <TextInput
                        placeholder="https://"
                        value={values.websiteUrl}
                        onChange={set('websiteUrl')}
                        disabled={!canUpdate}
                      />
                      <Field.Error />
                    </Field.Root>

                    <Field.Root {...field('supportEmail')}>
                      <Field.Label>{getMessage('brand.supportEmail')}</Field.Label>
                      <TextInput
                        value={values.supportEmail}
                        onChange={set('supportEmail')}
                        disabled={!canUpdate}
                      />
                      <Field.Error />
                    </Field.Root>

                    <Field.Root {...field('address', 'brand.address.hint')}>
                      <Field.Label>{getMessage('brand.address')}</Field.Label>
                      <Textarea
                        value={values.address}
                        onChange={set('address')}
                        disabled={!canUpdate}
                      />
                      <Field.Hint />
                    </Field.Root>
                  </Flex>
                </Box>

                <Box background="neutral0" hasRadius shadow="tableShadow" padding={6} marginTop={6}>
                  <Flex direction="column" alignItems="stretch" gap={1}>
                    <Typography variant="delta" tag="h2">
                      {getMessage('brand.variables.title')}
                    </Typography>
                    <Typography variant="pi" textColor="neutral600">
                      {getMessage('brand.variables')}
                    </Typography>
                    <Box tag="ul" marginTop={3}>
                      {BRAND_VARIABLES.map((name) => (
                        <VariableRow key={name} name={name} />
                      ))}
                    </Box>
                  </Flex>
                </Box>
              </Grid.Item>
              <Grid.Item col={7} s={12} direction="column" alignItems="stretch">
                <Box background="neutral0" hasRadius shadow="tableShadow" padding={4}>
                  <Flex direction="column" alignItems="stretch" gap={3}>
                    <Flex justifyContent="space-between" alignItems="flex-end" gap={4} wrap="wrap">
                      <Flex direction="column" alignItems="flex-start" gap={1}>
                        <Typography variant="sigma" textColor="neutral600">
                          {getMessage('brand.preview')}
                        </Typography>
                        <Typography variant="pi" textColor="neutral600">
                          {getMessage('brand.preview.hint')}
                        </Typography>
                      </Flex>
                      {designs.length > 1 && (
                        <Box minWidth="180px">
                          <SingleSelect
                            aria-label={getMessage('brand.preview.design')}
                            size="S"
                            value={design}
                            onChange={(value: string | number) => setDesign(String(value))}
                          >
                            {designs.map((option) => (
                              <SingleSelectOption key={option.id} value={option.id}>
                                {option.name}
                              </SingleSelectOption>
                            ))}
                          </SingleSelect>
                        </Box>
                      )}
                    </Flex>
                    <Box
                      hasRadius
                      overflow="hidden"
                      borderColor="neutral200"
                      borderStyle="solid"
                      borderWidth="1px"
                    >
                      {preview.data ? (
                        <PreviewFrame
                          html={preview.data}
                          inset="16px 24px"
                          title={getMessage('brand.preview')}
                          width="100%"
                          height="760"
                        />
                      ) : (
                        <Loader />
                      )}
                    </Box>
                  </Flex>
                </Box>
              </Grid.Item>
            </Grid.Root>
          )}
        </Layouts.Content>
      </Layouts.Root>
    </Main>
  );
};

export { BrandPage };
