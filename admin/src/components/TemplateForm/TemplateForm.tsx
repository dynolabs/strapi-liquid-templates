import { Form, Formik, type FormikErrors } from 'formik';
import { useState, type ChangeEvent, type ComponentProps, type ReactNode } from 'react';
import { styled } from 'styled-components';

import {
  Alert,
  Badge,
  Box,
  Button,
  Field,
  Flex,
  IconButton,
  JSONInput,
  SingleSelect,
  SingleSelectOption,
  Textarea,
  TextInput,
  Typography,
} from '@strapi/design-system';
import { Check, Expand } from '@strapi/icons';
import { BackButton, Layouts } from '@strapi/strapi/admin';

import { useMessage } from '../../hooks/useMessage';
import { useTemplatePreview } from '../../hooks/useTemplatePreview';
import { liquidTemplateSchema } from '../../utils/schema';
import { PreviewFrame } from '../PreviewFrame';
import { TemplatePreviewModal } from '../TemplatePreviewModal';

const TemplateBodyField = styled(Field.Root)`
  & > div {
    height: inherit;
  }
`;

const ExpandButton = styled(IconButton)`
  position: absolute;
  top: 0;
  right: 0;
`;

const CoreTemplateAlert = styled(Alert)`
  & > div > p:first-child {
    width: 100%;
  }

  & > button {
    display: none;
  }
`;

// Badge is typed as a div but forwards `tag` to Flex. Alert renders its children inside a
// <p>, so these badges have to stay spans for the markup to be valid.
const SpanBadge = Badge as unknown as (
  props: Omit<ComponentProps<typeof Badge>, 'tag'> & { tag: 'span' }
) => ReturnType<typeof Badge>;

/** Variables users-permissions passes to each core email */
const CORE_TEMPLATE_VARIABLES: Record<string, string[]> = {
  'email-confirmation': ['URL', 'SERVER_URL', 'ADMIN_URL', 'USER', 'CODE'],
  'reset-password': ['URL', 'SERVER_URL', 'ADMIN_URL', 'USER', 'TOKEN'],
};

export type TTemplateType = 'base' | 'custom' | 'core';

export type TBaseTemplate = { id: number; referenceId: string; bodyHtml?: string | null };

export type TTemplateFormValues = {
  referenceId: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  sampleData: string;
  baseTemplate: number | null;
};

type TProps = {
  type: TTemplateType;
  title: string;
  initialValues: TTemplateFormValues;
  baseTemplates?: TBaseTemplate[];
  /** Reference ID of the core template being edited */
  coreTemplateId?: string;
  canSubmit: boolean;
  isSubmitting: boolean;
  onSubmit: (values: TTemplateFormValues) => void;
  /** Extra header actions, shown before Save, given the current form values */
  headerActions?: (values: TTemplateFormValues) => ReactNode;
};

const TemplateForm = ({
  type,
  title,
  initialValues,
  baseTemplates,
  coreTemplateId,
  canSubmit,
  isSubmitting,
  onSubmit,
  headerActions,
}: TProps) => {
  const getMessage = useMessage();
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  const isBaseTemplate = type === 'base';
  const isCoreTemplate = type === 'core';
  const isCustomTemplate = !isBaseTemplate && !isCoreTemplate;

  return (
    <Formik<TTemplateFormValues>
      enableReinitialize
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={liquidTemplateSchema}
      validateOnBlur={false}
      validateOnChange={false}
    >
      {({ handleSubmit, values, handleChange, setFieldValue, errors, validateField }) => {
        const baseTemplate = baseTemplates?.find(({ id }) => id === values.baseTemplate) ?? null;
        const fieldError = (name: keyof FormikErrors<TTemplateFormValues>) =>
          errors?.[name] ? getMessage(errors[name] as string) : false;

        // Validate a field once its new value is in place
        const handleInputChange = async (
          event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
        ) => {
          await handleChange(event);
          validateField(event.target.name);
        };

        return (
          <Form noValidate onSubmit={handleSubmit}>
            <Layouts.Header
              id="title"
              title={title}
              navigationAction={<BackButton disabled={false} />}
              primaryAction={
                <Flex gap={2}>
                  {headerActions?.(values)}
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    disabled={!canSubmit}
                    startIcon={<Check />}
                  >
                    {getMessage('label.save')}
                  </Button>
                </Flex>
              }
            />

            <Layouts.Content>
              <Flex
                background="neutral0"
                direction="column"
                alignItems="stretch"
                gap={7}
                hasRadius
                paddingTop={6}
                paddingBottom={6}
                paddingLeft={7}
                paddingRight={7}
                shadow="filterShadow"
              >
                {isCoreTemplate && coreTemplateId && CORE_TEMPLATE_VARIABLES[coreTemplateId] && (
                  <CoreTemplateAlert
                    closeLabel={getMessage('label.close')}
                    title={getMessage('label.note')}
                    variant="warning"
                  >
                    <Flex tag="span" gap={4} wrap="wrap">
                      <Typography>{getMessage('core.variables.description')}</Typography>
                      <Flex tag="span" gap={2} wrap="wrap">
                        {CORE_TEMPLATE_VARIABLES[coreTemplateId].map((variable) => (
                          <SpanBadge key={variable} tag="span">
                            {variable}
                          </SpanBadge>
                        ))}
                      </Flex>
                    </Flex>
                  </CoreTemplateAlert>
                )}

                <Flex direction="row" gap={4} justifyContent="stretch" alignItems="start">
                  <Field.Root
                    flex="1"
                    id="referenceId"
                    hint={getMessage('input.referenceId.hint')}
                    error={fieldError('referenceId')}
                    required
                  >
                    <Field.Label>{getMessage('input.referenceId.label')}</Field.Label>
                    <TextInput
                      placeholder={getMessage('input.referenceId.placeholder')}
                      name="referenceId"
                      value={values.referenceId}
                      onChange={handleInputChange}
                      disabled={isCoreTemplate}
                    />
                    <Field.Error />
                    <Field.Hint />
                  </Field.Root>

                  <Field.Root
                    flex="1"
                    id="name"
                    hint={getMessage('input.name.hint')}
                    error={fieldError('name')}
                    required
                  >
                    <Field.Label>{getMessage('input.name.label')}</Field.Label>
                    <TextInput
                      placeholder={getMessage('input.name.placeholder')}
                      name="name"
                      value={values.name}
                      onChange={handleInputChange}
                      disabled={isCoreTemplate}
                    />
                    <Field.Error />
                    <Field.Hint />
                  </Field.Root>

                  {!isBaseTemplate && (
                    <Field.Root flex="1" id="subject" hint={getMessage('input.subject.hint')}>
                      <Field.Label>{getMessage('input.subject.label')}</Field.Label>
                      <TextInput
                        placeholder={getMessage('input.subject.placeholder')}
                        name="subject"
                        value={values.subject}
                        onChange={handleInputChange}
                      />
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>
                  )}

                  {!isBaseTemplate && (
                    <Field.Root
                      flex="1"
                      id="baseTemplate"
                      hint={getMessage('input.baseTemplate.hint')}
                    >
                      <Field.Label>{getMessage('input.baseTemplate.label')}</Field.Label>
                      <SingleSelect
                        name="baseTemplate"
                        placeholder={getMessage('input.baseTemplate.placeholder')}
                        value={values.baseTemplate ?? undefined}
                        onChange={(value: string | number) =>
                          setFieldValue('baseTemplate', Number(value))
                        }
                        onClear={() => setFieldValue('baseTemplate', null)}
                      >
                        {baseTemplates?.map((option) => (
                          <SingleSelectOption key={option.id} value={option.id}>
                            {option.referenceId}
                          </SingleSelectOption>
                        ))}
                      </SingleSelect>
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>
                  )}
                </Flex>

                <Flex direction="row" justifyContent="stretch" alignItems="stretch" gap={4}>
                  <Flex flex="1">
                    <TemplateBodyField
                      id="bodyHtml"
                      hint={getMessage('input.bodyHtml.hint')}
                      flex="1"
                      error={fieldError('bodyHtml')}
                      required
                    >
                      <Field.Label>{getMessage('input.bodyHtml.label')}</Field.Label>
                      <Textarea
                        placeholder={getMessage('input.bodyHtml.placeholder')}
                        name="bodyHtml"
                        rows={20}
                        value={values.bodyHtml}
                        onChange={handleInputChange}
                      />
                      <Field.Error />
                      <Field.Hint />
                    </TemplateBodyField>
                  </Flex>

                  <Flex flex="1" alignItems="stretch" direction="column">
                    <TemplatePreview
                      bodyHtml={values.bodyHtml}
                      sampleData={values.sampleData}
                      baseTemplate={isBaseTemplate ? null : baseTemplate}
                      isModalOpen={isPreviewModalOpen}
                      onToggleModal={setIsPreviewModalOpen}
                    />
                  </Flex>
                </Flex>

                <Flex direction="row" justifyContent="stretch" alignItems="start" gap={4}>
                  <Flex flex="1">
                    {isCustomTemplate && (
                      <Field.Root id="bodyText" hint={getMessage('input.bodyText.hint')} flex="1">
                        <Field.Label>{getMessage('input.bodyText.label')}</Field.Label>
                        <Textarea
                          placeholder={getMessage('input.bodyText.placeholder')}
                          name="bodyText"
                          rows={6}
                          value={values.bodyText}
                          onChange={handleInputChange}
                        />
                        <Field.Hint />
                      </Field.Root>
                    )}
                  </Flex>

                  <Flex flex="1">
                    <Field.Root
                      id="sampleData"
                      hint={getMessage('input.sampleData.hint')}
                      flex="1"
                      error={fieldError('sampleData')}
                    >
                      <Field.Label>{getMessage('input.sampleData.label')}</Field.Label>
                      <JSONInput
                        value={values.sampleData}
                        onChange={(value: string) => {
                          handleInputChange({
                            target: { name: 'sampleData', value },
                          } as ChangeEvent<HTMLInputElement>);
                        }}
                      />
                      <Field.Error />
                      <Field.Hint />
                    </Field.Root>
                  </Flex>
                </Flex>
              </Flex>
            </Layouts.Content>
          </Form>
        );
      }}
    </Formik>
  );
};

type TTemplatePreviewProps = {
  bodyHtml: string;
  sampleData: string;
  baseTemplate: TBaseTemplate | null;
  isModalOpen: boolean;
  onToggleModal: (open: boolean) => void;
};

const TemplatePreview = ({
  bodyHtml,
  sampleData,
  baseTemplate,
  isModalOpen,
  onToggleModal,
}: TTemplatePreviewProps) => {
  const getMessage = useMessage();
  const { html, error } = useTemplatePreview({ bodyHtml, sampleData, baseTemplate });

  let hint: ReactNode = getMessage('input.preview.hint');
  if (error) hint = undefined;

  return (
    <>
      <Field.Root flex="1" hint={hint} error={error ?? undefined}>
        <Field.Label>{getMessage('input.preview.label')}</Field.Label>
        <Box flex="1" borderColor="neutral200" background="neutral800" position="relative">
          <ExpandButton
            label={getMessage('label.expandPreview')}
            onClick={() => onToggleModal(true)}
            type="button"
          >
            <Expand />
          </ExpandButton>

          <PreviewFrame
            html={html}
            title={getMessage('input.preview.label')}
            height="100%"
            width="100%"
          />
        </Box>
        <Field.Error />
        <Field.Hint />
      </Field.Root>

      <TemplatePreviewModal isOpen={isModalOpen} onToggle={onToggleModal} content={html} />
    </>
  );
};

export { TemplateForm };
