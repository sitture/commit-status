import React, { Component } from 'react';
import './ProjectDetails.css';
var axios = require('axios');

const params = {};

if (process.env.REACT_APP_GITHUB_TOKEN) {
  params.headers = {
    Authorization: process.env.REACT_APP_GITHUB_TOKEN,
  };
}

export default class ProjectDetails extends Component {
  state = {
    commitDetails: null,
    shouldRefresh: false,
  };
  loadStatuses = async () => {
    const endpoint = `https://api.github.com/repos/${this.props.name}/commits`;
    try {
      const { data } = await axios.get(`${endpoint}/HEAD/status`, {
        ...params, params: { per_page: 100 },
      });
      const statuses = [...data.statuses];
      // Later pages must refer to the same commit even if HEAD moves.
      for (let page = 2; statuses.length < data.total_count; page++) {
        const next = await axios.get(`${endpoint}/${data.sha}/status`, {
          ...params, params: { per_page: 100, page },
        });
        if (!next.data.statuses.length) break;
        statuses.push(...next.data.statuses);
      }
      this.setState({ commitDetails: statuses, loadError: false });
    } catch (error) {
      this.setState({ loadError: true });
    }
  };

  componentDidMount = () => {
    this.loadStatuses();
  };

  componentDidUpdate = prevProps => {
    if (
      (this.props.isRefreshEnabled &&
        this.state.shouldRefresh &&
        !this.interval) ||
      prevProps.refreshIntervalMillis !== this.props.refreshIntervalMillis
    ) {
      // Refresh is allowed globally, this component should refresh, but is not refreshing
      this.stopLocalAutoRefresh();
      this.startLocalAutoRefresh();
    } else if (!this.props.isRefreshEnabled && this.interval) {
      // Refresh is NOT allowed globally, but this project is refreshing
      this.stopLocalAutoRefresh();
    }
  };

  componentWillUnmount() {
    this.stopLocalAutoRefresh();
  }

  interval = null;

  stopLocalAutoRefresh = () => {
    clearInterval(this.interval);
    this.interval = null;
  };

  startLocalAutoRefresh = () => {
    this.interval = setInterval(this.loadStatuses, this.props.refreshIntervalMillis);
  };

  toggleAutoRefresh(e) {
    e.stopPropagation(); // Prevent the click event from being fired on the parent elements as well
    if (!this.props.isRefreshEnabled) {
      // Should not be able to change state if refresh is disabeled globally
      return;
    }

    this.setState(
      prevState => {
        return {
          shouldRefresh: !prevState.shouldRefresh,
        };
      },
      () => {
        this.stopLocalAutoRefresh();

        if (this.state.shouldRefresh && this.props.isRefreshEnabled) {
          this.startLocalAutoRefresh();
        }
      }
    );
  }

  render() {
    if (this.state.loadError && !this.state.commitDetails) return <p>Could not load task statuses.</p>;
    if (!this.state.commitDetails) {
      return (
        <div>
          <h5>Loading details ...</h5>
        </div>
      );
    }
    let toggleMessage = 'Toggle Auto Refresh OFF';
    if (!this.props.isRefreshEnabled) {
      toggleMessage = 'Refresh Disabeled Globally';
    } else if (!this.state.shouldRefresh) {
      toggleMessage = 'Toggle Auto Refresh ON';
    }
    return (
      <div className="ProjectDetails">
        <button
          onClick={e => this.toggleAutoRefresh(e)}
          className="autoRefreshButton"
        >
          {toggleMessage}
        </button>
        <h4>Task statuses</h4>
        {this.state.loadError && <p>Could not refresh task statuses.</p>}
        {!this.state.commitDetails.length && <p>No task statuses reported.</p>}
        {this.state.commitDetails.map(status => (
          <div className="card" key={status.id}>
            <span className="name">{status.context}</span>
            <span>{status.state}</span>
            {status.description && <span className="message">{status.description}</span>}
            {status.target_url && /^https?:\/\//i.test(status.target_url) && (
              <a href={status.target_url} rel="noopener noreferrer" target="_blank"
                onClick={event => event.stopPropagation()}>
                View details
              </a>
            )}
          </div>
        ))}
      </div>
    );
  }
}
