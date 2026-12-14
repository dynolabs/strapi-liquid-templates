import * as yup from 'yup';

const REFERENCE_ID_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Empty, or a JSON object */
const isJsonObject = (value?: string | null) => {
  if (value === undefined || value === null || value === '') return true;
  try {
    const parsed = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
  } catch {
    return false;
  }
};

const liquidTemplateSchema = yup.object().shape({
  referenceId: yup
    .string()
    .required('input.referenceId.error')
    .matches(REFERENCE_ID_REGEX, 'input.referenceId.error.format'),
  name: yup.string().required('input.name.error'),
  subject: yup.string().optional(),
  bodyHtml: yup.string().required('input.bodyHtml.error'),
  sampleData: yup.string().nullable().test('is-json', 'input.sampleData.error', isJsonObject),
  bodyText: yup.string().optional(),
});

export { isJsonObject, liquidTemplateSchema };
