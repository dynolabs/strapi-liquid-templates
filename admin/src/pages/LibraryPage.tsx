import { useMemo, useState } from 'react';
import { useQuery } from 'react-query';
import { Link as RouterLink } from 'react-router-dom';
import styled from 'styled-components';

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

import { DrawnThumbnail, LiveThumbnail, Swatch } from '../components/LibraryThumbnail';
import { SideNavBar } from '../components/SideNavBar';
import { TemplatePreviewModal } from '../components/TemplatePreviewModal';
import { UseTemplateModal } from '../components/UseTemplateModal';
import { useMessage } from '../hooks/useMessage';
import { PERMISSIONS } from '../permissions';
import { PLUGIN_ID } from '../pluginId';
import {
  CATEGORY_ORDER,
  DEFAULT_BRAND_NAME,
  DEFAULT_DESIGN,
  libraryUrl,
  PRO_DESIGNS,
  type TBrand,
  type TLibraryChoice,
  type TLibraryDesign,
  type TLibraryEmail,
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

const ProBadge = () => (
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
);

const SwatchButton = styled.button<{ $selected: boolean }>`
  position: relative;
  padding: 2px;
  border-radius: 8px;
  border: 2px solid
    ${({ $selected, theme }) => ($selected ? theme.colors.primary600 : 'transparent')};
  background: none;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary600};
    outline-offset: 1px;
  }
`;

const LockDot = styled.span`
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: 7px;
  background: ${({ theme }) => theme.colors.neutral800};
`;

/** One email: its picture in the chosen design, the design swatches, Use and Preview */
const EmailCard = ({
  email,
  design,
  designs,
  installed,
  canCreate,
  brandKey,
  accent,
  onPick,
  onUse,
  onPreview,
}: {
  email: TLibraryEmail;
  design: TLibraryDesign;
  designs: TLibraryDesign[];
  installed: boolean;
  canCreate: boolean;
  brandKey: string;
  accent: string;
  onPick: (design: string) => void;
  onUse: (choice: TLibraryChoice) => void;
  onPreview: (html: string) => void;
}) => {
  const getMessage = useMessage();
  const { get } = useFetchClient();
  const { data } = useQuery(
    ['liquid-library-preview', email.id, design.id, brandKey],
    async () => {
      const response = await get<{ html: string; subject: string }>(
        libraryUrl(`/${email.id}/preview?design=${encodeURIComponent(design.id)}`)
      );
      return response.data;
    },
    { enabled: installed, keepPreviousData: true }
  );

  return (
    <Card>
      <Box position="relative">
        {installed ? (
          <LiveThumbnail html={data?.html} />
        ) : (
          <DrawnThumbnail design={design.id} accent={accent} />
        )}
        {!installed && <ProBadge />}
      </Box>
      <Flex direction="column" alignItems="stretch" gap={1} padding={4} flex="1">
        <Flex gap={2} justifyContent="space-between" alignItems="flex-start">
          <Typography variant="omega" fontWeight="semiBold" textColor="neutral800">
            {email.name}
          </Typography>
          {email.coreTemplate && <Badge>{getMessage('library.badge.account')}</Badge>}
        </Flex>
        <Typography variant="pi" textColor="neutral600">
          {getMessage('library.inDesign', { design: design.name })} · {email.description}
        </Typography>
        <Flex
          gap={1}
          paddingTop={3}
          wrap="wrap"
          role="group"
          aria-label={getMessage('library.designsOf', { name: email.name })}
        >
          {designs.map((option) => (
            <SwatchButton
              key={option.id}
              type="button"
              $selected={option.id === design.id}
              aria-pressed={option.id === design.id}
              title={option.name}
              aria-label={option.name}
              onClick={() => onPick(option.id)}
            >
              <Swatch colors={option.swatch} accent={accent} />
              {option.source === undefined && (
                <LockDot>
                  <Lock fill="neutral0" width="0.6rem" height="0.6rem" />
                </LockDot>
              )}
            </SwatchButton>
          ))}
        </Flex>
        <Flex gap={2} paddingTop={3} marginTop="auto" wrap="wrap">
          {installed ? (
            <>
              {canCreate && (
                <Button size="S" onClick={() => onUse({ email, design })}>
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
            </>
          ) : (
            <LinkButton size="S" variant="tertiary" tag={RouterLink} to={pluginUrl('get-pro')}>
              {getMessage('library.getWithPro')}
            </LinkButton>
          )}
        </Flex>
      </Flex>
    </Card>
  );
};

const LibraryPage = () => {
  const getMessage = useMessage();
  const { get } = useFetchClient();
  const {
    allowedActions: { canCreate },
  } = useRBAC({ create: PERMISSIONS.create });

  const [category, setCategory] = useState('all');
  /** `each` shows every email in the design picked on its card */
  const [designFilter, setDesignFilter] = useState('each');
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [using, setUsing] = useState<TLibraryChoice | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);

  const library = useQuery(['liquid-library'], async () => {
    const { data } = await get<{ data: { emails: TLibraryEmail[]; designs: TLibraryDesign[] } }>(
      libraryUrl()
    );
    return data.data;
  });
  const brand = useQuery(['liquid-brand'], async () => {
    const { data } = await get<{ data: TBrand }>(`/${PLUGIN_ID}/brand`);
    return data.data;
  });

  const emails = library.data?.emails ?? [];
  const installedDesigns = library.data?.designs ?? [];
  /** Installed designs, then the Pro designs that aren't, shown locked */
  const designs = useMemo(
    () => [
      ...installedDesigns,
      ...PRO_DESIGNS.filter((pro) => !installedDesigns.some((design) => design.id === pro.id)),
    ],
    [installedDesigns]
  );
  const lockedCount = designs.length - installedDesigns.length;

  const categories = useMemo(() => {
    const present = new Set(emails.map((email) => email.category));
    return [
      ...CATEGORY_ORDER.filter((name) => present.has(name)),
      ...[...present].filter((name) => !CATEGORY_ORDER.includes(name)),
    ];
  }, [emails]);

  const categoryLabel = (name: string) =>
    CATEGORY_ORDER.includes(name)
      ? getMessage(`library.category.${name}`)
      : name.charAt(0).toUpperCase() + name.slice(1);
  const designOf = (email: TLibraryEmail) => {
    const id = designFilter === 'each' ? (picked[email.id] ?? DEFAULT_DESIGN) : designFilter;
    return designs.find((design) => design.id === id) ?? designs[0];
  };
  const isInstalled = (design: TLibraryDesign) =>
    installedDesigns.some((installed) => installed.id === design.id);
  const brandKey = JSON.stringify(brand.data ?? {});
  const accent = brand.data?.color ?? '#3a4bd8';

  const filterButton = (active: boolean, label: string, onClick: () => void, key: string) => (
    <Button
      key={key}
      size="S"
      variant={active ? 'default' : 'tertiary'}
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
    </Button>
  );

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
          <Flex direction="column" alignItems="stretch" gap={5}>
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
              {['all', ...categories].map((name) =>
                filterButton(
                  category === name,
                  name === 'all' ? getMessage('library.category.all') : categoryLabel(name),
                  () => setCategory(name),
                  name
                )
              )}
            </Flex>
            <Flex gap={2} wrap="wrap" role="group" aria-label={getMessage('library.designFilter')}>
              {filterButton(
                designFilter === 'each',
                getMessage('library.design.each'),
                () => setDesignFilter('each'),
                'each'
              )}
              {designs.map((design) =>
                filterButton(
                  designFilter === design.id,
                  isInstalled(design) ? design.name : `${design.name} · Pro`,
                  () => setDesignFilter(design.id),
                  design.id
                )
              )}
            </Flex>

            {library.isLoading ? (
              <Loader />
            ) : (
              <Grid.Root gap={5}>
                {emails
                  .filter((email) => category === 'all' || email.category === category)
                  .map((email) => {
                    const design = designOf(email);
                    return (
                      <Grid.Item key={email.id} col={4} m={6} s={12} alignItems="stretch">
                        <EmailCard
                          email={email}
                          design={design}
                          designs={designs}
                          installed={isInstalled(design)}
                          canCreate={canCreate}
                          brandKey={brandKey}
                          accent={accent}
                          onPick={(id) => {
                            setPicked((current) => ({ ...current, [email.id]: id }));
                            setDesignFilter('each');
                          }}
                          onUse={setUsing}
                          onPreview={setPreviewHtml}
                        />
                      </Grid.Item>
                    );
                  })}
              </Grid.Root>
            )}

            {lockedCount > 0 && (
              <Typography variant="pi" textColor="neutral600">
                {getMessage('library.lockedNote')}
              </Typography>
            )}
          </Flex>
        </Layouts.Content>
      </Layouts.Root>

      <UseTemplateModal choice={using} onClose={() => setUsing(null)} />
      <TemplatePreviewModal
        isOpen={previewHtml !== null}
        content={previewHtml ?? ''}
        onToggle={(open) => !open && setPreviewHtml(null)}
      />
    </Main>
  );
};

export { LibraryPage };
