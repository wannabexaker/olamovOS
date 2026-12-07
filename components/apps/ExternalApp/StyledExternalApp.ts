import styled from "styled-components";

const StyledExternalApp = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;

  .content {
    flex: 1;
    min-height: 0;
    position: relative;
  }

  iframe {
    border: 0;
    height: 100%;
    width: 100%;
  }
`;

export default StyledExternalApp;
