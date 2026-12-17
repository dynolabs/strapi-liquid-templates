import { useEffect, useState } from 'react';
import { useMutation } from 'react-query';
import { useNavigate } from 'react-router-dom';

import { Button, Field, Flex, Modal, Radio, TextInput, Typography } from '@strapi/design-system';
import {
  type FetchError,
  useAPIErrorHandler,
  useFetchClient,
  useNotification,
} from '@strapi/strapi/admin';

import { useMessage } from '../../hooks/useMessage';
import { PLUGIN_ID } from '../../pluginId';
import { libraryUrl, suggestedReferenceId, type TLibraryChoice } from '../../utils/library';

type TResult =
  | { type: 'custom'; id: number; referenceId: string }
  | { type: 'core'; referenceId: string };

type TProps = {
  choice: TLibraryChoice | null;
  onClose: () => void;
};

const REFERENCE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Copies a library template into the user's templates, then opens the copy */
const UseTemplateModal = ({ choice, onClose }: Readonly<TProps>) => {
  const item = choice?.email ?? null;
  const design = choice?.design ?? null;
  const suggested = choice ? suggestedReferenceId(choice) : '';
  const getMessage = useMessage();
  const navigate = useNavigate();
  const { post } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatAPIError } = useAPIErrorHandler();

  const [target, setTarget] = useState<'custom' | 'core'>('custom');
  const [name, setName] = useState('');
  const [referenceId, setReferenceId] = useState('');

  useEffect(() => {
    setTarget(item?.coreTemplate ? 'core' : 'custom');
    setName(
      item && design ? (design.id === 'clean' ? item.name : `${item.name} (${design.name})`) : ''
    );
    setReferenceId('');
  }, [item, design]);

  const mutation = useMutation(
    async () => {
      const body =
        target === 'core'
          ? { target, design: design?.id }
          : { target, design: design?.id, name, referenceId: referenceId || undefined };
      const { data } = await post<TResult>(libraryUrl(`/${item?.id}/use`), body);
      return data;
    },
    {
      onSuccess: (result) => {
        toggleNotification({
          type: 'success',
          message: getMessage(result.type === 'core' ? 'library.use.replaced' : 'library.use.done'),
        });
        onClose();
        navigate(
          result.type === 'core'
            ? `/plugins/${PLUGIN_ID}/templates/core/${result.referenceId}`
            : `/plugins/${PLUGIN_ID}/templates/custom/${result.id}`
        );
      },
      onError: (error) => {
        toggleNotification({ type: 'danger', message: formatAPIError(error as FetchError) });
      },
    }
  );

  const referenceIdError =
    referenceId && !REFERENCE_ID.test(referenceId)
      ? getMessage('input.referenceId.error.format')
      : undefined;
  const coreName =
    item?.coreTemplate === 'reset_password'
      ? getMessage('core.emailTypes.resetPassword')
      : getMessage('core.emailTypes.confirmation');

  return (
    <Modal.Root open={choice !== null} onOpenChange={(open: boolean) => !open && onClose()}>
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>
            {getMessage('library.use.title', {
              name: item?.name ?? '',
              design: design?.name ?? '',
            })}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Flex direction="column" alignItems="stretch" gap={5}>
            {item?.coreTemplate && (
              <Field.Root name="target">
                <Field.Label>{getMessage('library.use.target')}</Field.Label>
                <Radio.Group
                  value={target}
                  onValueChange={(value: string) => setTarget(value as 'custom' | 'core')}
                >
                  <Radio.Item value="core">
                    {getMessage('library.use.core', { name: coreName })}
                  </Radio.Item>
                  <Radio.Item value="custom">{getMessage('library.use.custom')}</Radio.Item>
                </Radio.Group>
              </Field.Root>
            )}

            {target === 'core' ? (
              <Typography variant="omega" textColor="neutral600">
                {getMessage('library.use.coreHint', { name: coreName })}
              </Typography>
            ) : (
              <>
                <Field.Root name="name">
                  <Field.Label>{getMessage('input.name.label')}</Field.Label>
                  <TextInput
                    value={name}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setName(event.target.value)
                    }
                  />
                </Field.Root>
                <Field.Root
                  name="referenceId"
                  error={referenceIdError}
                  hint={getMessage('library.use.referenceIdHint', {
                    suggested,
                  })}
                >
                  <Field.Label>{getMessage('input.referenceId.label')}</Field.Label>
                  <TextInput
                    placeholder={suggested}
                    value={referenceId}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setReferenceId(event.target.value)
                    }
                  />
                  <Field.Error />
                  <Field.Hint />
                </Field.Root>
              </>
            )}
          </Flex>
        </Modal.Body>
        <Modal.Footer>
          <Modal.Close>
            <Button variant="tertiary">{getMessage('label.cancel')}</Button>
          </Modal.Close>
          <Button
            onClick={() => mutation.mutate()}
            loading={mutation.isLoading}
            disabled={Boolean(referenceIdError)}
            variant={target === 'core' ? 'danger-light' : 'default'}
          >
            {getMessage(target === 'core' ? 'library.use.replace' : 'library.use.add')}
          </Button>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
};

export { UseTemplateModal };
