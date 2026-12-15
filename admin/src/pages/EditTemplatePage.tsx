import { useMutation, useQuery } from 'react-query';
import { useParams } from 'react-router-dom';

import { Main } from '@strapi/design-system';
import {
  FetchError,
  useAPIErrorHandler,
  useFetchClient,
  useNotification,
  useRBAC,
} from '@strapi/strapi/admin';

import { Page } from '../components/Page';
import {
  TemplateForm,
  type TBaseTemplate,
  type TTemplateFormValues,
  type TTemplateType,
} from '../components/TemplateForm';
import type { TEditTemplateActionProps } from '../extensions';
import { useInjectedComponents } from '../hooks/useInjectedComponents';
import { useMessage } from '../hooks/useMessage';
import { PERMISSIONS } from '../permissions';
import { PLUGIN_ID } from '../pluginId';

type TTemplate = {
  referenceId?: string;
  name?: string;
  subject?: string | null;
  bodyHtml?: string | null;
  bodyText?: string | null;
  sampleData?: string | null;
  baseTemplate?: TBaseTemplate | null;
};

const getTemplateUrl = (type: TTemplateType, templateId?: string) => {
  switch (type) {
    case 'base':
      return `/${PLUGIN_ID}/base-templates/${templateId}`;
    case 'core':
      return `/${PLUGIN_ID}/core-templates/${templateId}`;
    default:
      return `/${PLUGIN_ID}/${templateId}`;
  }
};

const getPageTitleId = (type: TTemplateType) => {
  switch (type) {
    case 'base':
      return 'label.editBaseTemplate';
    case 'core':
      return 'label.editCoreTemplate';
    default:
      return 'label.editCustomTemplate';
  }
};

const toFormValues = (template?: TTemplate): TTemplateFormValues => ({
  referenceId: template?.referenceId ?? '',
  name: template?.name ?? '',
  subject: template?.subject ?? '',
  bodyHtml: template?.bodyHtml ?? '',
  bodyText: template?.bodyText ?? '',
  sampleData: template?.sampleData ?? '',
  baseTemplate: template?.baseTemplate?.id ?? null,
});

const EditTemplatePage = () => {
  const { type: typeParam, templateId } = useParams();
  const type: TTemplateType = typeParam === 'base' || typeParam === 'core' ? typeParam : 'custom';
  const { put, get } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatAPIError } = useAPIErrorHandler();
  const getMessage = useMessage();
  const {
    allowedActions: { canUpdate },
  } = useRBAC(PERMISSIONS.update);
  const injectedActions = useInjectedComponents<TEditTemplateActionProps>(
    'editTemplate',
    'actions'
  );

  const isBaseTemplate = type === 'base';
  const url = getTemplateUrl(type, templateId);

  const {
    data: template,
    isLoading: isLoadingTemplate,
    refetch: refetchTemplate,
    error,
  } = useQuery({
    queryKey: ['get-liquid-template', type, templateId],
    queryFn: async () => (await get<TTemplate>(type === 'custom' ? `${url}?populate=*` : url)).data,
    onError(err) {
      toggleNotification({ type: 'danger', message: formatAPIError(err as FetchError) });
    },
    retry: false,
    refetchOnWindowFocus: false,
  });

  const { data: baseTemplates, isLoading: isLoadingBaseTemplates } = useQuery({
    queryKey: ['get-base-templates'],
    queryFn: async () => (await get<TBaseTemplate[]>(`/${PLUGIN_ID}/base-templates`)).data,
    onError(err) {
      toggleNotification({ type: 'danger', message: formatAPIError(err as FetchError) });
    },
    enabled: !isBaseTemplate,
  });

  const mutation = useMutation({
    mutationFn: (body: TTemplateFormValues) =>
      put(
        url,
        isBaseTemplate
          ? { referenceId: body.referenceId, name: body.name, bodyHtml: body.bodyHtml }
          : body
      ),
    onError(err) {
      toggleNotification({ type: 'danger', message: formatAPIError(err as FetchError) });
    },
    async onSuccess() {
      toggleNotification({ type: 'success', message: getMessage('label.templateUpdated') });
      await refetchTemplate();
    },
  });

  if (isLoadingTemplate || (!isBaseTemplate && isLoadingBaseTemplates)) {
    return <Page.Loading />;
  }

  if (error) {
    return <Page.Error statusCode={(error as FetchError)?.status ?? 500} />;
  }

  const title = getMessage(getPageTitleId(type));

  return (
    <Main>
      <Page.Title>{title}</Page.Title>
      <TemplateForm
        type={type}
        title={title}
        initialValues={toFormValues(template)}
        baseTemplates={baseTemplates}
        coreTemplateId={type === 'core' ? templateId : undefined}
        canSubmit={canUpdate}
        isSubmitting={mutation.isLoading}
        onSubmit={(values) => mutation.mutate(values)}
        headerActions={(values) =>
          injectedActions.map(({ name, Component }) => (
            <Component
              key={name}
              type={type}
              templateId={templateId ?? ''}
              referenceId={template?.referenceId}
              values={values}
            />
          ))
        }
      />
    </Main>
  );
};

export { EditTemplatePage };
