import { NavLink } from 'react-router-dom';

import { SubNavLink, SubNavSection } from '@strapi/design-system';

import { useMessage } from '../../hooks/useMessage';
import { useProPromo } from '../../hooks/useProPromo';
import { PLUGIN_ID } from '../../pluginId';

/** A short Pro section in the side menu, shown while Liquid Email Templates Pro isn't installed */
const ProNavSection = () => {
  const getMessage = useMessage();
  const { showInMenu } = useProPromo();

  if (!showInMenu) return null;

  return (
    <SubNavSection label={getMessage('pro.menu.section')}>
      <SubNavLink tag={NavLink} to={{ pathname: `/plugins/${PLUGIN_ID}/get-pro` }} isSubSectionChild>
        {getMessage('pro.menu.link')}
      </SubNavLink>
    </SubNavSection>
  );
};

export { ProNavSection };
