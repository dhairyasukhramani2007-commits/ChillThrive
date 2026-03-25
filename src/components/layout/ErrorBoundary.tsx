
import React, { Component, ErrorInfo, ReactNode } from "react";
import TechnicalIssue from "@/pages/TechnicalIssue";

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        // Update state so the next render will show the fallback UI.
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <TechnicalIssue
                    error={this.state.error || undefined}
                    resetErrorBoundary={() => this.setState({ hasError: false, error: null })}
                />
            );
        }

        return this.props.children;
    }
}
