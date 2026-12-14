import { useMutation, useQuery } from 'react-query';
import { Navigate, useNavigate, useParams } from 'react-router-dom';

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
} from '../components/TemplateForm';
import { useMessage } from '../hooks/useMessage';
import { PERMISSIONS } from '../permissions';
import { PLUGIN_ID } from '../pluginId';

const EMPTY_TEMPLATE: TTemplateFormValues = {
  referenceId: '',
  name: '',
  subject: '',
  bodyHtml: '',
  bodyText: '',
  sampleData: '',
  baseTemplate: null,
};

const CreateTemplatePage = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const { get, post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatAPIError } = useAPIErrorHandler();
  const getMessage = useMessage();
  const {
    allowedActions: { canCreate },
    isLoading: isLoadingPermissions,
  } = useRBAC(PERMISSIONS.create);

  const isBaseTemplate = type === 'base';

  const { data: baseTemplates, isLoading: isLoadingBaseTemplates } = useQuery({
    queryKey: ['get-base-templates'],
    queryFn: async () => (await get<TBaseTemplate[]>(`/${PLUGIN_ID}/base-templates`)).data,
    onError(error) {
      toggleNotification({ type: 'danger', message: formatAPIError(error as FetchError) });
    },
    enabled: !isBaseTemplate,
  });

  const mutation = useMutation({
    mutationFn: (body: TTemplateFormValues) =>
      post<{ id: number }>(
        isBaseTemplate ? `/${PLUGIN_ID}/base-templates` : `/${PLUGIN_ID}`,
        isBaseTemplate
          ? { referenceId: body.referenceId, name: body.name, bodyHtml: body.bodyHtml }
          : body
      ),
    onError(error) {
      toggleNotification({ type: 'danger', message: formatAPIError(error as FetchError) });
    },
    onSuccess({ data }) {
      toggleNotification({ type: 'success', message: getMessage('label.templateCreated') });
      navigate(`/plugins/${PLUGIN_ID}/templates/${type}/${data.id}`, { replace: true });
    },
  });

  if (type !== 'base' && type !== 'custom') {
    return <Navigate to={`/plugins/${PLUGIN_ID}/templates/base`} replace />;
  }

  if (isLoadingPermissions || (!isBaseTemplate && isLoadingBaseTemplates)) {
    return <Page.Loading />;
  }

  if (!canCreate) {
    return <Page.Error statusCode={403} />;
  }

  const title = getMessage(isBaseTemplate ? 'label.createBaseTemplate' : 'label.createCustomTemplate');

  return (
    <Main>
      <Page.Title>{title}</Page.Title>
      <TemplateForm
        type={type}
        title={title}
        initialValues={EMPTY_TEMPLATE}
        baseTemplates={baseTemplates}
        canSubmit={canCreate}
        isSubmitting={mutation.isLoading}
        onSubmit={(values) => mutation.mutate(values)}
      />
    </Main>
  );
};

export { CreateTemplatePage };
