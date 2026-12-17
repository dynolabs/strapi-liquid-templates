import { Box, Button, Flex, Grid, LinkButton, Main, Typography } from '@strapi/design-system';
import { ExternalLink } from '@strapi/icons';
import { BackButton, Layouts } from '@strapi/strapi/admin';

import { SideNavBar } from '../components/SideNavBar';
import { useMessage } from '../hooks/useMessage';
import { PRO_URLS, useProPromo } from '../hooks/useProPromo';

const FEATURES = [
  'deliveryLogs',
  'failover',
  'triggers',
  'designs',
  'testSend',
  'partials',
] as const;

/** Describes Liquid Email Templates Pro and links to its page on dovespire.com */
const ProPage = () => {
  const getMessage = useMessage();
  const { proInstalled, hidden, setHidden } = useProPromo();

  return (
    <Main>
      <Layouts.Root sideNav={<SideNavBar />}>
        <Layouts.Header
          id="title"
          title={getMessage('pro.page.title')}
          subtitle={getMessage('pro.page.subtitle')}
          navigationAction={<BackButton disabled={false} />}
          primaryAction={
            <LinkButton href={PRO_URLS.product} isExternal endIcon={<ExternalLink />}>
              {getMessage('pro.page.cta')}
            </LinkButton>
          }
        />
        <Layouts.Content>
          <Flex direction="column" alignItems="stretch" gap={6}>
            {proInstalled && (
              <Box background="success100" borderColor="success200" hasRadius padding={4}>
                <Typography textColor="success700">{getMessage('pro.page.installed')}</Typography>
              </Box>
            )}

            <Grid.Root gap={4}>
              {FEATURES.map((feature) => (
                <Grid.Item key={feature} col={6} s={12} alignItems="stretch">
                  <Box
                    background="neutral0"
                    hasRadius
                    shadow="tableShadow"
                    padding={6}
                    width="100%"
                  >
                    <Flex direction="column" alignItems="flex-start" gap={2}>
                      <Typography variant="delta" tag="h2">
                        {getMessage(`pro.feature.${feature}.title`)}
                      </Typography>
                      <Typography textColor="neutral600">
                        {getMessage(`pro.feature.${feature}.text`)}
                      </Typography>
                    </Flex>
                  </Box>
                </Grid.Item>
              ))}
            </Grid.Root>

            <Box background="neutral0" hasRadius shadow="tableShadow" padding={6}>
              <Flex direction="column" alignItems="flex-start" gap={3}>
                <Typography variant="delta" tag="h2">
                  {getMessage('pro.page.howTitle')}
                </Typography>
                <Typography textColor="neutral600">{getMessage('pro.page.howText')}</Typography>
                <Flex gap={2} wrap="wrap">
                  <LinkButton
                    href={PRO_URLS.docs}
                    isExternal
                    variant="secondary"
                    endIcon={<ExternalLink />}
                  >
                    {getMessage('pro.page.docs')}
                  </LinkButton>
                  {!proInstalled && (
                    <Button variant="tertiary" onClick={() => setHidden(!hidden)}>
                      {getMessage(hidden ? 'pro.page.showInMenu' : 'pro.page.hideFromMenu')}
                    </Button>
                  )}
                </Flex>
              </Flex>
            </Box>
          </Flex>
        </Layouts.Content>
      </Layouts.Root>
    </Main>
  );
};

export { ProPage };
