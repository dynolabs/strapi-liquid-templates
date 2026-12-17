import { useMemo, useState } from 'react';
import { useQuery } from 'react-query';
import { Link as RouterLink } from 'react-router-dom';

import {
  Alert,
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Link,
  LinkButton,
  Loader,
  Main,
  Typography,
} from '@strapi/design-system';
import { Lock } from '@strapi/icons';
import { BackButton, Layouts, useFetchClient, useRBAC } from '@strapi/strapi/admin';

import { DrawnThumbnail, LiveThumbnail } from '../components/LibraryThumbnail';
import { SideNavBar } from '../components/SideNavBar';
import { TemplatePreviewModal } from '../components/TemplatePreviewModal';
import { UseTemplateModal } from '../components/UseTemplateModal';
import { useMessage } from '../hooks/useMessage';
import { useProPromo } from '../hooks/useProPromo';
import { PERMISSIONS } from '../permissions';
import { PLUGIN_ID } from '../pluginId';
import {
  CATEGORY_ORDER,
  DEFAULT_BRAND_NAME,
  libraryUrl,
  PRO_LIBRARY,
  type TBrand,
  type TLibraryItem,
} from '../utils/library';

const pluginUrl = (path: string) => `/plugins/${PLUGIN_ID}/${path}`;

const Card = ({ children }: { children: React.ReactNode }) => (
  <Box
    background="neutral0"
    hasRadius
    shadow="tableShadow"
    overflow="hidden"
    width="100%"
    height="100%"
  >
    <Flex direction="column" alignItems="stretch" height="100%">
      {children}
    </Flex>
  </Box>
);

/** One installed library template: a live thumbnail, Use and Preview */
const TemplateCard = ({
  item,
  canCreate,
  brandKey,
  onUse,
  onPreview,
}: {
  item: TLibraryItem;
  canCreate: boolean;
  brandKey: string;
  onUse: (item: TLibraryItem) => void;
  onPreview: (html: string) => void;
}) => {
  const getMessage = useMessage();
  const { get } = useFetchClient();
  const { data } = useQuery(['liquid-library-preview', item.id, brandKey], async () => {
    const response = await get<{ html: string; subject: string }>(
      libraryUrl(`/${item.id}/preview`)
    );
    return response.data;
  });

  return (
    <Card>
      <LiveThumbnail html={data?.html} />
      <Flex direction="column" alignItems="stretch" gap={1} padding={4} flex="1">
        <Flex gap={2} justifyContent="space-between" alignItems="flex-start">
          <Typography variant="omega" fontWeight="semiBold" textColor="neutral800">
            {item.name}
          </Typography>
          {item.coreTemplate && <Badge>{getMessage('library.badge.account')}</Badge>}
        </Flex>
        <Typography variant="pi" textColor="neutral600">
          {item.description}
        </Typography>
        <Flex gap={2} paddingTop={3} marginTop="auto">
          {canCreate && (
            <Button size="S" onClick={() => onUse(item)}>
              {getMessage('library.use')}
            </Button>
          )}
          <Button
            size="S"
            variant="tertiary"
            disabled={!data}
            onClick={() => data && onPreview(data.html)}
          >
            {getMessage('library.preview')}
          </Button>
        </Flex>
      </Flex>
    </Card>
  );
};

/** A Pro template that isn't installed: a drawn picture and a link to the Pro page */
const LockedCard = ({
  name,
  category,
  layout,
  accent,
}: (typeof PRO_LIBRARY)[number] & { accent: string }) => {
  const getMessage = useMessage();
  return (
    <Card>
      <Box position="relative">
        <DrawnThumbnail layout={layout} accent={accent} />
        <Box
          position="absolute"
          top={3}
          right={3}
          background="neutral800"
          hasRadius
          paddingLeft={2}
          paddingRight={2}
          paddingTop={1}
          paddingBottom={1}
        >
          <Flex gap={1} alignItems="center">
            <Lock fill="neutral0" width="1rem" height="1rem" />
            <Typography variant="pi" fontWeight="bold" textColor="neutral0">
              Pro
            </Typography>
          </Flex>
        </Box>
      </Box>
      <Flex direction="column" alignItems="stretch" gap={1} padding={4} flex="1">
        <Typography variant="omega" fontWeight="semiBold" textColor="neutral800">
          {name}
        </Typography>
        <Typography variant="pi" textColor="neutral600">
          {getMessage('library.lockedDescription', {
            category: getMessage(`library.category.${category}`),
            layout: layout.charAt(0).toUpperCase() + layout.slice(1),
          })}
        </Typography>
        <Flex paddingTop={3} marginTop="auto">
          <LinkButton size="S" variant="tertiary" tag={RouterLink} to={pluginUrl('get-pro')}>
            {getMessage('library.seeInPro')}
          </LinkButton>
        </Flex>
      </Flex>
    </Card>
  );
};

const LibraryPage = () => {
  const getMessage = useMessage();
  const { get } = useFetchClient();
  const { proInstalled } = useProPromo();
  const {
    allowedActions: { canCreate },
  } = useRBAC({ create: PERMISSIONS.create });

  const [category, setCategory] = useState('all');
  const [using, setUsing] = useState<TLibraryItem | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  const library = useQuery(['liquid-library'], async () => {
    const { data } = await get<{ data: TLibraryItem[] }>(libraryUrl());
    return data.data;
  });
  const brand = useQuery(['liquid-brand'], async () => {
    const { data } = await get<{ data: TBrand }>(`/${PLUGIN_ID}/brand`);
    return data.data;
  });

  const items = library.data ?? [];
  const locked = proInstalled
    ? []
    : PRO_LIBRARY.filter((pro) => !items.some((item) => item.id === pro.id));
  const categories = useMemo(() => {
    const present = new Set([...items, ...locked].map((item) => item.category));
    return [
      ...CATEGORY_ORDER.filter((name) => present.has(name)),
      ...[...present].filter((name) => !CATEGORY_ORDER.includes(name)),
    ];
  }, [items, locked]);

  const categoryLabel = (name: string) =>
    CATEGORY_ORDER.includes(name)
      ? getMessage(`library.category.${name}`)
      : name.charAt(0).toUpperCase() + name.slice(1);
  const shown = (item: { category: string }) => category === 'all' || item.category === category;
  const brandKey = JSON.stringify(brand.data ?? {});
  const accent = brand.data?.color ?? '#3a4bd8';

  return (
    <Main>
      <Layouts.Root sideNav={<SideNavBar />}>
        <Layouts.Header
          id="title"
          title={getMessage('library.title')}
          subtitle={getMessage('library.subtitle')}
          navigationAction={<BackButton disabled={false} />}
          primaryAction={
            <LinkButton variant="secondary" tag={RouterLink} to={pluginUrl('brand')}>
              {getMessage('brand.title')}
            </LinkButton>
          }
        />
        <Layouts.Content>
          <Flex direction="column" alignItems="stretch" gap={6}>
            {brand.data?.name === DEFAULT_BRAND_NAME && (
              <Alert
                variant="default"
                title={getMessage('library.brandAlert.title')}
                closeLabel={getMessage('label.close')}
                action={
                  <Link tag={RouterLink} to={pluginUrl('brand')}>
                    {getMessage('library.brandAlert.action')}
                  </Link>
                }
              >
                {getMessage('library.brandAlert.text')}
              </Alert>
            )}

            <Flex gap={2} wrap="wrap" role="group" aria-label={getMessage('library.filter')}>
              {['all', ...categories].map((name) => (
                <Button
                  key={name}
                  size="S"
                  variant={category === name ? 'default' : 'tertiary'}
                  aria-pressed={category === name}
                  onClick={() => setCategory(name)}
                >
                  {name === 'all' ? getMessage('library.category.all') : categoryLabel(name)}
                </Button>
              ))}
            </Flex>

            {library.isLoading ? (
              <Loader />
            ) : (
              <Grid.Root gap={5}>
                {items.filter(shown).map((item) => (
                  <Grid.Item key={item.id} col={4} m={6} s={12} alignItems="stretch">
                    <TemplateCard
                      item={item}
                      canCreate={canCreate}
                      brandKey={brandKey}
                      onUse={setUsing}
                      onPreview={setPreviewHtml}
                    />
                  </Grid.Item>
                ))}
                {locked.filter(shown).map((pro) => (
                  <Grid.Item key={pro.id} col={4} m={6} s={12} alignItems="stretch">
                    <LockedCard {...pro} accent={accent} />
                  </Grid.Item>
                ))}
              </Grid.Root>
            )}

            {locked.length > 0 && (
              <Typography variant="pi" textColor="neutral600">
                {getMessage('library.lockedNote')}
              </Typography>
            )}
          </Flex>
        </Layouts.Content>
      </Layouts.Root>

      <UseTemplateModal item={using} onClose={() => setUsing(null)} />
      <TemplatePreviewModal
        isOpen={previewHtml !== null}
        content={previewHtml ?? ''}
        onToggle={(open) => !open && setPreviewHtml(null)}
      />
    </Main>
  );
};

export { LibraryPage };
