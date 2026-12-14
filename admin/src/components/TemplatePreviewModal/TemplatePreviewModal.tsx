import "react-device-frameset/styles/marvel-devices.min.css";
import "react-device-frameset/styles/device-emulator.min.css";

import { DeviceFrameset } from "react-device-frameset";
import styled from "styled-components";

import { Button, Flex, Modal, Tabs } from "@strapi/design-system";

import { useMessage } from "../../hooks/useMessage";
import { PreviewFrame } from "../PreviewFrame";

const ModalContent = styled(Modal.Content)`
  max-width: inherit;
  max-height: inherit;
  width: 100%;
  height: 100%;
`;

const ModalBody = styled(Modal.Body)`
  & > div {
    padding: 0;
  }

  & > div > div {
    height: 100%;
  }
`;

type TProps = {
  isOpen: boolean;
  content: string;
  onToggle: (status: boolean) => void;
};

const TemplatePreviewModal = ({ isOpen, content, onToggle }: Readonly<TProps>) => {
  const getMessage = useMessage();

  return (
    <Modal.Root open={isOpen} onOpenChange={onToggle}>
      <ModalContent>
        <Modal.Header>
          <Modal.Title>{getMessage('label.templatePreview')}</Modal.Title>
        </Modal.Header>
        <ModalBody id="modal-body">
          <Tabs.Root defaultValue="desktop" variant="simple">
            <Tabs.List aria-label={getMessage("label.previewDevices")}>
              <Tabs.Trigger value="desktop">{getMessage("label.desktop")}</Tabs.Trigger>
              <Tabs.Trigger value="mobile">{getMessage("label.mobile")}</Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="desktop">
              <Flex justifyContent="center" alignItems="center">
                <DeviceFrameset device="MacBook Pro">
                  <PreviewFrame
                    html={content}
                    title={getMessage("label.templatePreview")}
                    height="100%"
                    width="100%"
                  />
                </DeviceFrameset>
              </Flex>
            </Tabs.Content>

            <Tabs.Content value="mobile">
              <Flex justifyContent="center" alignItems="center">
                <DeviceFrameset device="iPhone 4s" color="silver">
                  <PreviewFrame
                    html={content}
                    title={getMessage("label.templatePreview")}
                    height="100%"
                    width="100%"
                  />
                </DeviceFrameset>
              </Flex>
            </Tabs.Content>
          </Tabs.Root>
        </ModalBody>
        <Modal.Footer>
          <Modal.Close>
            <Button variant="tertiary">{getMessage("label.close")}</Button>
          </Modal.Close>
        </Modal.Footer>
      </ModalContent>
    </Modal.Root>
  );
};

export { TemplatePreviewModal };
