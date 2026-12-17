import { NavLink } from "react-router-dom";

import {
    SubNav, SubNavHeader, SubNavLink, SubNavSection, SubNavSections
} from "@strapi/design-system";

import { PLUGIN_ID } from "../../pluginId";
import { useMessage } from "../../hooks/useMessage";
import { useInjectedComponents } from "../../hooks/useInjectedComponents";
import { ProNavSection } from "../ProNavSection";

const SideNavBar = () => {
  const getMessage = useMessage();
  const injectedLinks = useInjectedComponents('sideNav', 'links');

  const LINKS = [
    {
      id: 1,
      label: getMessage('label.baseTemplates'),
      href: `/plugins/${PLUGIN_ID}/templates/base`,
    },
    {
      id: 2,
      label: getMessage('label.customTemplates'),
      href: `/plugins/${PLUGIN_ID}/templates/custom`,
    },
    {
      id: 3,
      label: getMessage('label.coreTemplates'),
      href: `/plugins/${PLUGIN_ID}/templates/core`,
    },
  ];

  return (
    <SubNav aria-label={getMessage('label.templateTypes')}>
      <SubNavHeader label={getMessage('plugin.name')} />
      <SubNavSections>
        <SubNavSection label={getMessage('label.templateTypes')}>
          {LINKS.map((link) => (
            <SubNavLink
              tag={NavLink}
              to={{
                pathname: link.href,
              }}
              key={link.id}
              isSubSectionChild
            >
              {link.label}
            </SubNavLink>
          ))}
        </SubNavSection>
        {injectedLinks.map(({ name, Component }) => (
          <Component key={name} />
        ))}
        <ProNavSection />
      </SubNavSections>
    </SubNav>
  );
};

export { SideNavBar };
