import {
  Body,
  Button,
  Container,
  Head,
  Html,
  Preview,
  Tailwind,
  Text,
} from "@react-email/components";

interface MagicLinkEmailProps {
  email: string;
  link: string;
}

export const MagicLinkTemplate = ({ email, link }: MagicLinkEmailProps) => {
  const previewText = `Login to RunTrack`;

  return (
    <Html>
      <Head />
      <Tailwind>
        <Body className="mx-auto my-auto bg-white px-2 font-sans">
          <Preview>{previewText}</Preview>
          <Container className="mx-auto my-[40px] max-w-[465px] rounded border border-[#eaeaea] p-[20px]">
            <Text className="text-[14px] text-black leading-[24px] text-center">
              Hello {email},
            </Text>
            <Text className="text-[14px] text-black leading-[24px] text-center">
              Click the button below to log into your account.
            </Text>
            <div className="text-center mt-[32px] mb-[32px]">
              <Button
                className="rounded bg-[#000000] px-5 py-3 font-semibold text-[12px] text-white no-underline"
                href={link}
              >
                Log in
              </Button>
            </div>
            <Text className="text-[14px] text-black leading-[24px] text-center">
              Or copy and paste this URL into your browser:
              <br />
              <a href={link} className="text-blue-600 no-underline">
                {link}
              </a>
            </Text>
            <Text className="text-[#666666] text-[12px] leading-[24px] mt-[26px] text-center">
              If you did not request this login, you can safely ignore this
              email.
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default MagicLinkTemplate;
