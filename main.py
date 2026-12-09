from datasets import load_dataset


def main():
    ds = load_dataset("microsoft/orca-agentinstruct-1M-v1")
    print(ds)


if __name__ == "__main__":
    main()
