import styled from "styled-components";

const StyledLinkBar = styled.div`
  align-items: center;
  background: #1a0f33;
  border-bottom: 1px solid #3a2660;
  display: flex;
  flex-shrink: 0;
  font-size: 12px;
  gap: 6px;
  height: 30px;
  padding: 0 6px 0 10px;

  .url {
    color: #e9e0ff;
    cursor: text;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    user-select: all;
    white-space: nowrap;
  }

  a,
  button {
    align-items: center;
    background: transparent;
    border: 1px solid #4b3478;
    border-radius: 4px;
    color: #cbb8f0;
    cursor: pointer;
    display: flex;
    font-size: 12px;
    height: 22px;
    justify-content: center;
    text-decoration: none;

    &:hover {
      border-color: #c0f;
      color: #fff;
    }

    &:focus-visible {
      outline: 2px solid #c0f;
      outline-offset: 1px;
    }
  }

  a {
    width: 28px;
  }

  button {
    min-width: 82px;
    padding: 0 8px;
  }

  @media (pointer: coarse) {
    height: 42px;

    a,
    button {
      height: 34px;
    }

    a {
      width: 42px;
    }
  }
`;

export default StyledLinkBar;
