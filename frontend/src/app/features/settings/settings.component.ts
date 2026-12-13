import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Project, Module, Release, ReleaseItem, CatalogValue, Person, UserAccount } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import { FilterStateService } from '../../core/services/filter-state.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="settings-page">
      <div class="header-banner">
        <div>
          <h1 class="page-title">Master Data & Settings</h1>
          <p class="page-subtitle">Central management for Projects, Modules, Releases, Release Units, Catalogs, and Team Members.</p>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="tabs-header">
        <button class="tab-btn" [class.active]="activeTab === 'projects'" (click)="selectTab('projects')">
          <span>Projects & Modules</span>
          <span class="tab-count">{{ projects.length }}</span>
        </button>
        <button class="tab-btn" [class.active]="activeTab === 'releases'" (click)="selectTab('releases')">
          <span>Releases</span>
          <span class="tab-count">{{ releases.length }}</span>
        </button>
        <button class="tab-btn" [class.active]="activeTab === 'units'" (click)="selectTab('units')">
          <span>Release Units</span>
          <span class="tab-count">{{ items.length }}</span>
        </button>
        <button class="tab-btn" [class.active]="activeTab === 'catalogs'" (click)="selectTab('catalogs')">
          <span>Catalog Values</span>
        </button>
        <button class="tab-btn" [class.active]="activeTab === 'people'" (click)="selectTab('people')">
          <span>Team Members</span>
          <span class="tab-count">{{ people.length }}</span>
        </button>
        <button *ngIf="authService.isAdmin()" class="tab-btn" [class.active]="activeTab === 'users'" (click)="selectTab('users')">
          <span>User Accounts</span>
          <span class="tab-count">{{ users.length }}</span>
        </button>
      </div>

      <!-- TAB 1: RELEASE UNITS -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'units'">
        <div class="tab-banner">
          <h3>Release Units (Release Items)</h3>
          <button *ngIf="authService.canEditAnyProject()" class="btn btn-action-lg" (click)="openUnitModal()">+ New Release Unit</button>
        </div>

        <!-- Filter Toolbar -->
        <div class="filter-toolbar mb-4">
          <div class="filter-group search-box">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" class="filter-input" placeholder="Search by release unit name..." [(ngModel)]="unitFilterText" (ngModelChange)="onUnitFilterChange()">
          </div>

          <div class="filter-group">
            <label class="filter-label">Project:</label>
            <select class="filter-select" [(ngModel)]="unitFilterProject" (change)="onUnitFilterProjectChange()">
              <option value="all">All Projects</option>
              <option *ngFor="let p of projects" [value]="p.name">{{ p.name }}</option>
            </select>
          </div>

          <div class="filter-group">
            <label class="filter-label">Module:</label>
            <select class="filter-select" [(ngModel)]="unitFilterModule" (change)="onUnitFilterChange()">
              <option value="all">All Modules</option>
              <option *ngFor="let m of filteredUnitModules" [value]="m.name">{{ m.name }}</option>
            </select>
          </div>

          <div class="filter-group">
            <label class="filter-label">Release:</label>
            <select class="filter-select" [(ngModel)]="unitFilterRelease" (change)="onUnitFilterChange()">
              <option value="all">All Releases</option>
              <option *ngFor="let r of filteredUnitReleasePackages" [value]="r.name">{{ r.name }}</option>
            </select>
          </div>

          <button class="btn btn-outline btn-sm reset-btn" *ngIf="hasUnitFilters()" (click)="resetUnitFilters()">Reset Filters</button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th (click)="toggleUnitSort('id')" class="sortable">
                  ID <span class="sort-icon" *ngIf="unitSortColumn === 'id'">{{ unitSortDirection === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th (click)="toggleUnitSort('title')" class="sortable">
                  TITLE <span class="sort-icon" *ngIf="unitSortColumn === 'title'">{{ unitSortDirection === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th>Module</th>
                <th>Release</th>
                <th>Type</th>
                <th>Priority</th>
                <th>Owner</th>
                <th>Jira Key</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let item of processedUnits">
                <td>#{{ item.id }}</td>
                <td class="font-semibold" [title]="item.description || item.title">{{ item.title }}</td>
                <td>{{ item.module?.name }}</td>
                <td>{{ item.release?.name || item.release?.code }}</td>
                <td>{{ item.item_type?.label }}</td>
                <td><span [style.color]="item.priority?.color" class="font-bold">{{ item.priority?.label }}</span></td>
                <td>{{ item.owner?.display_name || 'Unassigned' }}</td>
                <td><a *ngIf="item.jira_url" [href]="item.jira_url" target="_blank" class="jira-link">{{ item.jira_key || 'Jira' }}</a><span *ngIf="!item.jira_url">—</span></td>
                <td class="actions-cell">
                  <ng-container *ngIf="canEditItem(item); else unitRo">
                    <button class="btn btn-outline btn-sm" (click)="openUnitModal(item)">Edit</button>
                    <button class="btn btn-danger-sm" (click)="confirmDelete('unit', item.id, item.title)">Delete</button>
                  </ng-container>
                  <ng-template #unitRo><span class="ro-pill">Read-only</span></ng-template>
                </td>
              </tr>
              <tr *ngIf="processedUnits.length === 0">
                <td colspan="9" class="empty-table-cell">No release units match the filter criteria.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: PROJECTS & MODULES -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'projects'">
        <div class="tab-banner">
          <h3>Projects & Modules</h3>
          <div class="banner-actions">
            <button *ngIf="authService.canEditAnyProject()" class="btn btn-action-lg" (click)="openModuleModal()">+ New Module</button>
            <button *ngIf="authService.isAdmin()" class="btn btn-primary" (click)="openProjectModal()">+ New Project</button>
          </div>
        </div>

        <div class="projects-list">
          <div class="project-block" *ngFor="let p of projects">
            <div class="project-header">
              <div>
                <div class="project-title-row">
                  <span class="project-title">{{ p.name }} ({{ p.code }})</span>
                  <span class="status-badge" [style.color]="p.status?.color || '#10B981'">{{ p.status?.label || 'Active' }}</span>
                  <span class="owner-pill" *ngIf="p.owner">Lead: {{ p.owner.display_name }}</span>
                  <span class="editors-pill" *ngIf="getAdditionalEditors(p).length > 0">Editors: {{ formatAdditionalEditors(p) }}</span>
                  <span class="ro-pill" *ngIf="!authService.canEditProject(p)">Read-only</span>
                </div>
                <span class="project-desc">{{ p.description }}</span>
              </div>
              <div class="actions-cell" *ngIf="authService.isAdmin()">
                <button class="btn btn-outline btn-sm" (click)="openProjectModal(p)">Edit Project</button>
                <button class="btn btn-danger-sm" (click)="confirmDelete('project', p.id, p.name)">Delete Project</button>
              </div>
            </div>

            <div class="modules-grid">
              <div class="module-card" *ngFor="let m of p.modules">
                <div class="module-info">
                  <span class="module-name" [title]="m.description || m.name">{{ m.name }}</span>
                  <span class="module-code">Code: {{ m.code }}</span>
                </div>
                <div class="actions-cell" *ngIf="authService.canEditProject(p)">
                  <button class="btn btn-outline btn-sm" (click)="openModuleModal(m)">Edit</button>
                  <button class="btn btn-danger-sm" (click)="confirmDelete('module', m.id, m.name)">Delete</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 3: RELEASES -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'releases'">
        <div class="tab-banner">
          <div class="banner-title-group">
            <h3>Release Packages</h3>
            <div class="filter-group ml-4">
              <label class="filter-label">Project:</label>
              <select class="filter-select" [(ngModel)]="releaseFilterProject" (change)="onReleaseFilterProjectChange()">
                <option value="all">All Projects</option>
                <option *ngFor="let p of projects" [value]="p.name">{{ p.name }}</option>
              </select>
            </div>
          </div>
          <button *ngIf="authService.canEditAnyProject()" class="btn btn-action-lg" (click)="openReleaseModal()">+ New Release Package</button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th (click)="toggleReleaseSort('id')" class="sortable">
                  ID <span class="sort-icon" *ngIf="releaseSortColumn === 'id'">{{ releaseSortDirection === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th>Project</th>
                <th (click)="toggleReleaseSort('name')" class="sortable">
                  RELEASE NAME <span class="sort-icon" *ngIf="releaseSortColumn === 'name'">{{ releaseSortDirection === 'asc' ? '↑' : '↓' }}</span>
                </th>
                <th>Target Date</th>
                <th>Status</th>
                <th>Owner</th>
                <th>Scope Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of processedReleases">
                <td>#{{ r.id }}</td>
                <td><span class="font-bold text-accent">{{ r.project?.name || '—' }}</span></td>
                <td>{{ r.name }}</td>
                <td>{{ r.target_date || 'Not Set' }}</td>
                <td><span class="status-badge" [style.color]="r.status?.color">{{ r.status?.label }}</span></td>
                <td>{{ r.owner?.display_name || 'Unassigned' }}</td>
                <td class="max-w-desc">{{ r.scope || '—' }}</td>
                <td class="actions-cell">
                  <ng-container *ngIf="authService.canEditProjectId(r.project_id); else relRo">
                    <button class="btn btn-outline btn-sm" (click)="openReleaseModal(r)">Edit</button>
                    <button class="btn btn-danger-sm" (click)="confirmDelete('release', r.id, r.name)">Delete</button>
                  </ng-container>
                  <ng-template #relRo><span class="ro-pill">Read-only</span></ng-template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 4: CATALOG VALUES -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'catalogs'">
        <div class="tab-banner">
          <h3>Controlled Catalog Values</h3>
          <button *ngIf="authService.isAdmin()" class="btn btn-action-lg" (click)="openCatalogModal()">+ New Catalog Value</button>
        </div>

        <div class="catalog-categories">
          <div class="category-block" *ngFor="let catKey of catalogCategories">
            <h4 class="category-title">{{ getCategoryLabel(catKey) }} ({{ catalogMap[catKey].length }})</h4>
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Code</th>
                  <th>Label</th>
                  <th>Description</th>
                  <th>Hex Color</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let c of catalogMap[catKey]">
                  <td class="font-mono text-muted">#{{ c.id }}</td>
                  <td><code>{{ c.code }}</code></td>
                  <td class="font-bold">{{ c.label }}</td>
                  <td>{{ c.description || '—' }}</td>
                  <td>
                    <span class="color-sample" [style.background-color]="c.color"></span>
                    <span>{{ c.color }}</span>
                  </td>
                  <td>{{ c.sort_order }}</td>
                  <td class="actions-cell">
                    <ng-container *ngIf="authService.isAdmin(); else catRo">
                      <button class="btn btn-outline btn-sm" (click)="openCatalogModal(c)">Edit</button>
                      <button class="btn btn-danger-sm" *ngIf="!c.is_system" (click)="confirmDelete('catalog', c.id, c.label)">Delete</button>
                    </ng-container>
                    <ng-template #catRo><span class="ro-pill">Read-only</span></ng-template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 5: TEAM MEMBERS -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'people'">
        <div class="tab-banner">
          <h3>Team Members</h3>
          <button *ngIf="authService.isAdmin()" class="btn btn-action-lg" (click)="openPersonModal()">+ Add Team Member</button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Display Name</th>
                <th>Role Title</th>
                <th>Team</th>
                <th>Email</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of people">
                <td>#{{ p.id }}</td>
                <td class="font-bold">{{ p.display_name }}</td>
                <td>{{ p.role_title || '—' }}</td>
                <td>{{ p.team || '—' }}</td>
                <td>{{ p.email || '—' }}</td>
                <td class="actions-cell">
                  <ng-container *ngIf="authService.isAdmin(); else personRo">
                    <button class="btn btn-outline btn-sm" (click)="openPersonModal(p)">Edit</button>
                    <button class="btn btn-danger-sm" (click)="confirmDelete('person', p.id, p.display_name)">Delete</button>
                  </ng-container>
                  <ng-template #personRo><span class="ro-pill">Read-only</span></ng-template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 6: USER ACCOUNTS (ADMIN ONLY) -->
      <div class="tab-content glass-card" *ngIf="activeTab === 'users' && authService.isAdmin()">
        <div class="tab-banner">
          <div>
            <h3>User Accounts &amp; Access Control</h3>
            <p class="sub-hint">Create leader accounts with temporary passwords. Users must set a new password on their first sign-in.</p>
          </div>
          <button class="btn btn-action-lg" (click)="openCreateUserModal()">+ New User Account</button>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Corporate Email</th>
                <th>Role</th>
                <th>Assigned Projects</th>
                <th>Password</th>
                <th>Status</th>
                <th>Last Sign-In</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of users">
                <td class="font-bold">{{ u.name }}</td>
                <td>{{ u.email }}</td>
                <td><span class="role-chip" [class]="'chip-' + u.role">{{ authService.getRoleLabel(u.role) }}</span></td>
                <td>
                  <span *ngIf="u.role === 'admin'" class="text-muted">All Projects</span>
                  <span *ngIf="u.role !== 'admin' && u.led_projects && u.led_projects.length > 0">
                    {{ formatLedProjects(u) }}
                  </span>
                  <span *ngIf="u.role !== 'admin' && (!u.led_projects || u.led_projects.length === 0)" class="text-muted">None (Read-only)</span>
                </td>
                <td>
                  <span class="pwd-chip" [class.pwd-pending]="u.must_change_password">
                    {{ u.must_change_password ? 'Temp Pending' : 'Set' }}
                  </span>
                </td>
                <td>
                  <span class="status-chip" [class.chip-inactive]="!u.is_active">
                    {{ u.is_active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td>{{ u.last_login_at ? (u.last_login_at | date:'yyyy-MM-dd HH:mm') : 'Never' }}</td>
                <td class="actions-cell">
                  <button class="btn btn-outline btn-sm" (click)="openEditUserModal(u)">Edit</button>
                  <button class="btn btn-outline btn-sm" (click)="openResetPasswordModal(u)">Reset Password</button>
                </td>
              </tr>
              <tr *ngIf="users.length === 0">
                <td colspan="8" class="empty-table-cell">No user accounts registered yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MODALS -->

      <!-- Unit Modal -->
      <div class="modal-overlay" *ngIf="showUnitModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingUnitId ? 'Edit Release Unit' : 'New Release Unit' }}</h3>
            <button class="close-btn" (click)="showUnitModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Title <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="unitForm.title">
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" [(ngModel)]="unitForm.description" rows="2" placeholder="Detailed description or scope of this release unit..."></textarea>
            </div>
            <div class="form-row">
              <div class="form-group col">
                <label>Module <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="unitForm.module_id" (change)="onUnitModuleChange()">
                  <option *ngFor="let m of editableModules" [ngValue]="m.id">{{ m.name }} ({{ m.project?.name || 'Project ' + m.project_id }})</option>
                </select>
              </div>
              <div class="form-group col">
                <label>Release Package <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="unitForm.release_id">
                  <option *ngFor="let r of availableUnitReleases" [ngValue]="r.id">{{ r.name }} ({{ r.project?.name || 'Project ' + r.project_id }})</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group col">
                <label>Type <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="unitForm.item_type_id">
                  <option *ngFor="let t of catalogMap['release_item_type']" [ngValue]="t.id">{{ t.label }}</option>
                </select>
              </div>
              <div class="form-group col">
                <label>Priority <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="unitForm.priority_id">
                  <option *ngFor="let p of catalogMap['priority']" [ngValue]="p.id">{{ p.label }}</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group col">
                <label>Owner (Developer)</label>
                <select class="form-control" [(ngModel)]="unitForm.owner_person_id">
                  <option [ngValue]="null">Unassigned</option>
                  <option *ngFor="let p of people" [ngValue]="p.id">{{ p.display_name }}</option>
                </select>
              </div>
              <div class="form-group col">
                <label>Jira Key</label>
                <input type="text" class="form-control" [(ngModel)]="unitForm.jira_key" placeholder="e.g. RPT-104">
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showUnitModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveUnit()">Save Unit</button>
          </div>
        </div>
      </div>

      <!-- Project Modal -->
      <div class="modal-overlay" *ngIf="showProjectModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingProjectId ? 'Edit Project' : 'New Project' }}</h3>
            <button class="close-btn" (click)="showProjectModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Project Name <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="projectForm.name" placeholder="e.g. Reports">
            </div>

            <div class="form-row">
              <div class="form-group col">
                <label>Project Code <span class="required-star">*</span></label>
                <input type="text" class="form-control" [(ngModel)]="projectForm.code" placeholder="e.g. REPORTS">
              </div>
              <div class="form-group col">
                <label>Project Status <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="projectForm.status_id">
                  <option *ngFor="let s of catalogMap['project_status']" [ngValue]="s.id">{{ s.label }}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Primary Project Lead / PO</label>
              <select class="form-control" [(ngModel)]="projectForm.owner_person_id">
                <option [ngValue]="null">Unassigned</option>
                <option *ngFor="let p of people" [ngValue]="p.id">{{ p.display_name }} ({{ p.role_title }})</option>
              </select>
            </div>

            <div class="form-group">
              <label>Additional Project Editors — {{ projectForm.editor_person_ids.length }} selected</label>
              <div class="editors-checklist">
                <button
                  type="button"
                  class="editor-check-btn"
                  [class.selected]="isProjectEditorSelected(p.id)"
                  *ngFor="let p of people"
                  (click)="toggleProjectEditor(p.id)"
                >
                  <span class="custom-check" [class.checked]="isProjectEditorSelected(p.id)">
                    <svg *ngIf="isProjectEditorSelected(p.id)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </span>
                  <span class="editor-label">
                    <span class="editor-name">{{ p.display_name }}</span>
                    <small class="editor-role" *ngIf="p.role_title">({{ p.role_title }})</small>
                  </span>
                </button>
              </div>
              <small class="sub-hint">Click any member to select or unselect. Selected members with a Project Lead account can edit this project's modules, releases, matrix, activations, and action items.</small>
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" [(ngModel)]="projectForm.description" rows="2" placeholder="Overall project scope and purpose..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showProjectModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveProject()">Save Project</button>
          </div>
        </div>
      </div>

      <!-- Module Modal -->
      <div class="modal-overlay" *ngIf="showModuleModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingModuleId ? 'Edit Module' : 'New Module' }}</h3>
            <button class="close-btn" (click)="showModuleModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Project <span class="required-star">*</span></label>
              <select class="form-control" [(ngModel)]="moduleForm.project_id">
                <option *ngFor="let p of editableProjects" [ngValue]="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>Module Name <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="moduleForm.name" placeholder="e.g. Payrun History">
            </div>
            <div class="form-group">
              <label>Module Code <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="moduleForm.code" placeholder="e.g. PH">
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" [(ngModel)]="moduleForm.description" rows="2" placeholder="Detailed description of this functional module..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showModuleModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveModule()">Save Module</button>
          </div>
        </div>
      </div>

      <!-- Release Modal -->
      <div class="modal-overlay" *ngIf="showReleaseModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingReleaseId ? 'Edit Release Package' : 'New Release Package' }}</h3>
            <button class="close-btn" (click)="showReleaseModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group col">
                <label>Project <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="releaseForm.project_id">
                  <option *ngFor="let p of editableProjects" [ngValue]="p.id">{{ p.name }}</option>
                </select>
              </div>
              <div class="form-group col">
                <label>Status <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="releaseForm.status_id">
                  <option *ngFor="let s of catalogMap['release_status']" [ngValue]="s.id">{{ s.label }}</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Release Name <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="releaseForm.name" placeholder="e.g. Reports 2026.08 Summary & ePay">
            </div>

            <div class="form-row">
              <div class="form-group col">
                <label>Release Code <span class="required-star">*</span></label>
                <input type="text" class="form-control" [(ngModel)]="releaseForm.code" placeholder="e.g. REL-RPT-202608">
              </div>
              <div class="form-group col">
                <label>Target Date (yyyy-mm-dd)</label>
                <input type="date" class="form-control" [(ngModel)]="releaseForm.target_date" placeholder="yyyy-mm-dd">
              </div>
            </div>

            <div class="form-group">
              <label>Owner (Release Lead)</label>
              <select class="form-control" [(ngModel)]="releaseForm.owner_person_id">
                <option [ngValue]="null">Unassigned</option>
                <option *ngFor="let p of people" [ngValue]="p.id">{{ p.display_name }} ({{ p.role_title }})</option>
              </select>
            </div>

            <div class="form-group">
              <label>Release Notes URL</label>
              <input type="text" class="form-control" [(ngModel)]="releaseForm.release_notes_url" placeholder="e.g. https://confluence.company.com/display/RPT/Release+Notes">
            </div>

            <div class="form-group">
              <label>Scope Description (max 500 chars)</label>
              <textarea class="form-control" [(ngModel)]="releaseForm.scope" rows="2" maxlength="500" placeholder="Summary of scope included in this release package..."></textarea>
            </div>

            <div class="form-group">
              <label>Notes / Context (max 500 chars)</label>
              <textarea class="form-control" [(ngModel)]="releaseForm.notes" rows="2" maxlength="500" placeholder="Additional release package notes or deployment instructions..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showReleaseModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveRelease()">Save Release Package</button>
          </div>
        </div>
      </div>

      <!-- Catalog Modal -->
      <div class="modal-overlay" *ngIf="showCatalogModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingCatalogId ? 'Edit Catalog Value' : 'New Catalog Value' }}</h3>
            <button class="close-btn" (click)="showCatalogModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Category <span class="required-star">*</span></label>
              <select class="form-control" [(ngModel)]="catalogForm.category" [disabled]="!!editingCatalogId">
                <option *ngFor="let catKey of catalogCategories" [value]="catKey">{{ getCategoryLabel(catKey) }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>Code <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="catalogForm.code" placeholder="e.g. ready_for_qa" [disabled]="!!editingCatalogId">
            </div>
            <div class="form-group">
              <label>Label <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="catalogForm.label" placeholder="e.g. Ready for QA">
            </div>
            <div class="form-group">
              <label>Hex Color</label>
              <input type="color" class="form-control color-input" [(ngModel)]="catalogForm.color">
            </div>
            <div class="form-group">
              <label>Description</label>
              <textarea class="form-control" [(ngModel)]="catalogForm.description" rows="2"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showCatalogModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveCatalog()">Save Catalog Value</button>
          </div>
        </div>
      </div>

      <!-- Person Modal -->
      <div class="modal-overlay" *ngIf="showPersonModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingPersonId ? 'Edit Team Member' : 'New Team Member' }}</h3>
            <button class="close-btn" (click)="showPersonModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Display Name <span class="required-star">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="personForm.display_name" placeholder="e.g. Alexis (Frontend Dev)">
            </div>
            <div class="form-group">
              <label>Role Title</label>
              <input type="text" class="form-control" [(ngModel)]="personForm.role_title" placeholder="e.g. Frontend Developer">
            </div>
            <div class="form-group">
              <label>Team</label>
              <input type="text" class="form-control" [(ngModel)]="personForm.team" placeholder="e.g. Operations">
            </div>
            <div class="form-group">
              <label>Email</label>
              <input type="email" class="form-control" [(ngModel)]="personForm.email">
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showPersonModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="savePerson()">Save Person</button>
          </div>
        </div>
      </div>

      <!-- User Account Create / Edit Modal -->
      <div class="modal-overlay" *ngIf="showUserModal">
        <div class="modal-content">
          <div class="modal-header">
            <h3>{{ editingUserId ? 'Edit User Account' : 'New User Account' }}</h3>
            <button class="close-btn" (click)="showUserModal = false">×</button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Link to Team Member (People)</label>
              <select class="form-control" [(ngModel)]="userForm.person_id" (change)="onUserPersonSelect()">
                <option [ngValue]="null">— Create new Team Member automatically —</option>
                <option *ngFor="let p of availablePeopleForUser" [ngValue]="p.id">{{ p.display_name }} ({{ p.email || 'No email' }})</option>
              </select>
            </div>

            <div class="form-row">
              <div class="form-group col">
                <label>Display Name <span class="required-star">*</span></label>
                <input type="text" class="form-control" [(ngModel)]="userForm.name" placeholder="e.g. Ximena">
              </div>
              <div class="form-group col">
                <label>Role <span class="required-star">*</span></label>
                <select class="form-control" [(ngModel)]="userForm.role">
                  <option value="lead">Project Lead</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer (Read-only)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>Corporate Email <span class="required-star">*</span></label>
              <input type="email" class="form-control" [(ngModel)]="userForm.email" placeholder="name@paymentevolution.com">
            </div>

            <div class="form-group" *ngIf="!editingUserId">
              <label>Temporary Password (min 8 chars) <span class="required-star">*</span></label>
              <div class="pwd-row">
                <input type="text" class="form-control" [(ngModel)]="userForm.temporary_password">
                <button type="button" class="btn btn-outline btn-sm" (click)="generateTempPassword('create')">Generate</button>
                <button type="button" class="btn btn-outline btn-sm" (click)="copyToClipboard(userForm.temporary_password)">Copy</button>
              </div>
              <small class="sub-hint">Share this temporary password with the leader. They will be forced to change it on first sign-in.</small>
            </div>

            <div class="form-group" *ngIf="editingUserId">
              <label class="checkbox-inline">
                <input type="checkbox" [(ngModel)]="userForm.is_active">
                <span>Account Active (uncheck to revoke access)</span>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showUserModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="saveUser()">{{ editingUserId ? 'Save Changes' : 'Create Account' }}</button>
          </div>
        </div>
      </div>

      <!-- Reset Password Modal -->
      <div class="modal-overlay" *ngIf="showResetPasswordModal && resetPasswordTarget">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Reset Password — {{ resetPasswordTarget.name }}</h3>
            <button class="close-btn" (click)="showResetPasswordModal = false">×</button>
          </div>
          <div class="modal-body">
            <p class="sub-hint">Set a new temporary password for <strong>{{ resetPasswordTarget.email }}</strong>. Existing sessions will be signed out immediately.</p>
            <div class="form-group">
              <label>New Temporary Password (min 8 chars) <span class="required-star">*</span></label>
              <div class="pwd-row">
                <input type="text" class="form-control" [(ngModel)]="resetTempPassword">
                <button type="button" class="btn btn-outline btn-sm" (click)="generateTempPassword('reset')">Generate</button>
                <button type="button" class="btn btn-outline btn-sm" (click)="copyToClipboard(resetTempPassword)">Copy</button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="showResetPasswordModal = false">Cancel</button>
            <button class="btn btn-primary" (click)="submitResetPassword()">Reset Password</button>
          </div>
        </div>
      </div>

      <!-- Universal Soft Delete Confirmation Modal -->
      <div class="modal-overlay" *ngIf="showDeleteModal">
        <div class="modal-content border-red">
          <div class="modal-header">
            <h3 class="delete-modal-title">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>Confirm Soft Delete</span>
            </h3>
            <button class="close-btn" (click)="closeDeleteModal()">×</button>
          </div>
          <div class="modal-body">
            <p class="delete-msg">Are you sure you want to soft-delete <strong>"{{ deleteTargetName }}"</strong>?</p>
            <p class="delete-sub">This record will be soft-deleted from active views while preserving historical audit logs in MariaDB.</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline" (click)="closeDeleteModal()">Cancel</button>
            <button class="btn btn-danger-action" (click)="confirmSoftDelete()">Confirm Soft Delete</button>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .settings-page { display: flex; flex-direction: column; gap: 1.5rem; }
    .page-title { font-size: 1.75rem; font-weight: 700; color: #FFF; }
    .page-subtitle { color: var(--text-muted); font-size: 0.9rem; }

    .border-red { border-color: rgba(239, 68, 68, 0.4); }
    .btn-danger-action {
      background: #EF4444; color: #FFF; border: 1px solid #DC2626;
      padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 600; cursor: pointer;
      box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4); transition: var(--transition-fast);
    }
    .btn-danger-action:hover { background: #DC2626; transform: translateY(-1px); }

    .delete-modal-title { color: #F87171; display: flex; align-items: center; gap: 0.5rem; font-size: 1.15rem; }
    .delete-msg { font-size: 0.95rem; color: #FFF; margin-bottom: 0.5rem; }
    .delete-sub { font-size: 0.8rem; color: var(--text-muted); }

    .tabs-header { display: flex; gap: 0.75rem; border-bottom: 1px solid var(--bg-surface-border); padding-bottom: 0.5rem; }
    .tab-btn {
      display: flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1.1rem;
      background: transparent; border: none; border-radius: var(--radius-md);
      color: var(--text-muted); font-weight: 600; font-size: 0.875rem; cursor: pointer; transition: var(--transition-fast);
    }
    .tab-btn:hover { color: #FFF; background: rgba(255, 255, 255, 0.05); }
    .tab-btn.active { color: #FFF; background: var(--accent-primary); box-shadow: 0 4px 12px var(--accent-glow); }
    .tab-count { background: rgba(255, 255, 255, 0.2); padding: 0.1rem 0.45rem; border-radius: 9999px; font-size: 0.75rem; }

    .tab-banner { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; }
    .tab-banner h3 { font-size: 1.2rem; color: #FFF; }
    .banner-actions { display: flex; gap: 0.75rem; }

    /* Filter Toolbar Styles (Matching Environment Tracking Matrix) */
    .filter-toolbar {
      display: flex; flex-wrap: wrap; align-items: center; gap: 1rem;
      padding-bottom: 1.25rem; margin-bottom: 1rem; border-bottom: 1px solid var(--bg-surface-border);
    }
    .filter-group { display: flex; align-items: center; gap: 0.4rem; }
    .search-box {
      position: relative; background: #0F172A; border: 1px solid var(--bg-surface-border);
      border-radius: var(--radius-md); padding: 0.35rem 0.65rem; display: flex; align-items: center; gap: 0.5rem; min-width: 240px;
    }
    .search-box svg { color: var(--text-muted); flex-shrink: 0; }
    .filter-input { background: none; border: none; outline: none; color: #FFF; font-size: 0.825rem; width: 100%; }
    .filter-label { font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; }
    .filter-select {
      background: #0F172A; border: 1px solid var(--bg-surface-border); border-radius: var(--radius-md);
      color: #FFF; font-size: 0.8rem; padding: 0.35rem 0.6rem; outline: none; cursor: pointer;
    }
    .reset-btn { font-size: 0.75rem; padding: 0.3rem 0.6rem; }

    .btn-action-lg {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem;
      border-radius: var(--radius-md); background: linear-gradient(135deg, #6366F1 0%, #4F46E5 100%);
      color: #FFF; font-weight: 600; font-size: 0.85rem; border: 1px solid rgba(129, 140, 248, 0.4);
      box-shadow: 0 3px 10px rgba(99, 102, 241, 0.35); cursor: pointer; transition: var(--transition-fast);
    }
    .btn-danger-sm {
      background: rgba(239, 68, 68, 0.15); color: #F87171; border: 1px solid rgba(239, 68, 68, 0.3);
      padding: 0.25rem 0.55rem; border-radius: 4px; font-size: 0.75rem; cursor: pointer;
    }
    .btn-danger-sm:hover { background: #EF4444; color: #FFF; }

    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th { padding: 0.85rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); border-bottom: 1px solid var(--bg-surface-border); }
    .data-table td { padding: 0.85rem 1rem; border-bottom: 1px solid rgba(255, 255, 255, 0.04); font-size: 0.85rem; vertical-align: middle; }

    .actions-cell { display: flex; gap: 0.4rem; }
    .jira-link { font-weight: 600; color: #60A5FA; }

    /* Projects list */
    .projects-list { display: flex; flex-direction: column; gap: 1.25rem; }
    .required-star { color: #EF4444; font-weight: bold; margin-left: 0.15rem; }
    .project-block { background: rgba(15, 23, 42, 0.5); border: 1px solid var(--bg-surface-border); border-radius: var(--radius-md); padding: 1.25rem; }
    .project-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
    .project-title-row { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.25rem; }
    .project-title { font-size: 1.1rem; font-weight: 700; color: #FFF; }
    .status-badge { font-weight: 700; font-size: 0.8rem; background: rgba(255,255,255,0.06); padding: 0.15rem 0.5rem; border-radius: 4px; }
    .owner-pill { font-size: 0.75rem; color: var(--accent-primary); font-weight: 600; background: rgba(99, 102, 241, 0.12); padding: 0.15rem 0.5rem; border-radius: 4px; }
    .project-desc { font-size: 0.8rem; color: var(--text-muted); display: block; }

    .modules-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0.75rem; }
    .module-card { background: rgba(30, 41, 59, 0.7); border: 1px solid var(--bg-surface-border); border-radius: 8px; padding: 0.75rem 1rem; display: flex; justify-content: space-between; align-items: center; }
    .module-name { font-weight: 600; color: #FFF; display: block; font-size: 0.9rem; }
    .module-code { font-size: 0.75rem; color: var(--text-subtle); }

    /* Catalog categories */
    .catalog-categories { display: flex; flex-direction: column; gap: 1.5rem; }
    .category-block { background: rgba(15, 23, 42, 0.4); border: 1px solid var(--bg-surface-border); border-radius: var(--radius-md); padding: 1rem; }
    .category-title { font-size: 1rem; color: var(--accent-primary); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.03em; }
    .color-sample { display: inline-block; width: 14px; height: 14px; border-radius: 50%; margin-right: 0.4rem; vertical-align: middle; }

    .form-row { display: flex; gap: 1rem; }
    .form-row .col { flex: 1; }
    .color-input { height: 40px; padding: 0.2rem; cursor: pointer; }

    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .modal-header h3 { font-size: 1.1rem; color: #FFF; }
    .close-btn { background: none; border: none; color: var(--text-muted); font-size: 1.5rem; cursor: pointer; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.5rem; }
    .ro-pill { font-size: 0.72rem; font-weight: 600; padding: 0.2rem 0.55rem; border-radius: 999px; background: rgba(148, 163, 184, 0.15); color: #94A3B8; border: 1px solid rgba(148, 163, 184, 0.3); }
    .sub-hint { font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem; display: block; }
    .pwd-row { display: flex; gap: 0.5rem; align-items: center; }
    .pwd-row .form-control { flex: 1; }
    .checkbox-inline { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; }
    .role-chip, .pwd-chip, .status-chip { font-size: 0.72rem; font-weight: 700; padding: 0.18rem 0.55rem; border-radius: 999px; display: inline-block; }
    .chip-admin { background: rgba(99, 102, 241, 0.2); color: #A5B4FC; }
    .chip-lead { background: rgba(16, 185, 129, 0.2); color: #6EE7B7; }
    .chip-viewer { background: rgba(148, 163, 184, 0.2); color: #CBD5E1; }
    .pwd-chip { background: rgba(16, 185, 129, 0.15); color: #6EE7B7; }
    .pwd-pending { background: rgba(245, 158, 11, 0.2); color: #FCD34D; }
    .status-chip { background: rgba(16, 185, 129, 0.15); color: #6EE7B7; }
    .chip-inactive { background: rgba(239, 68, 68, 0.2); color: #FCA5A5; }
    .editors-pill { font-size: 0.72rem; font-weight: 600; padding: 0.15rem 0.55rem; border-radius: 999px; background: rgba(99, 102, 241, 0.15); color: #A5B4FC; border: 1px solid rgba(99, 102, 241, 0.3); }
    .editors-checklist { max-height: 170px; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 0.4rem; padding: 0.5rem; border-radius: 8px; background: rgba(15, 23, 42, 0.6); border: 1px solid var(--bg-surface-border); }
    .editor-check-btn { display: flex; align-items: center; gap: 0.5rem; width: 100%; text-align: left; padding: 0.4rem 0.55rem; border-radius: 6px; background: rgba(30, 41, 59, 0.55); border: 1px solid rgba(255, 255, 255, 0.08); color: var(--text-main); cursor: pointer; font-size: 0.8rem; }
    .editor-check-btn:hover { background: rgba(99, 102, 241, 0.14); border-color: rgba(99, 102, 241, 0.4); }
    .editor-check-btn.selected { background: rgba(99, 102, 241, 0.22); border-color: #6366F1; }
    .custom-check { width: 16px; height: 16px; border-radius: 4px; border: 1.5px solid #64748B; background: #0F172A; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .custom-check.checked { background: #6366F1; border-color: #6366F1; }
    .editor-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem; line-height: 1.2; }
    .editor-name { font-weight: 600; color: #FFF; }
    .editor-role { color: var(--text-muted); font-size: 0.7rem; }
  `]
})
export class SettingsComponent implements OnInit {
  activeTab: 'units' | 'projects' | 'releases' | 'catalogs' | 'people' | 'users' = 'projects';
  releaseFilterProject: string = 'all';

  // Release Units tab filter state
  unitFilterText: string = '';
  unitFilterProject: string = 'all';
  unitFilterModule: string = 'all';
  unitFilterRelease: string = 'all';

  items: ReleaseItem[] = [];
  projects: Project[] = [];
  modulesList: Module[] = [];
  releases: Release[] = [];
  people: Person[] = [];
  users: UserAccount[] = [];
  catalogMap: { [key: string]: CatalogValue[] } = {};

  // Modals state
  showUnitModal = false;
  editingUnitId: number | null = null;
  unitForm = { title: '', description: '', module_id: 0, release_id: 0, item_type_id: 0, priority_id: 0, owner_person_id: null as number | null, jira_key: '' };

  showProjectModal = false;
  editingProjectId: number | null = null;
  projectForm = { name: '', code: '', description: '', status_id: 0, owner_person_id: null as number | null, editor_person_ids: [] as number[] };

  showModuleModal = false;
  editingModuleId: number | null = null;
  moduleForm = { project_id: 0, name: '', code: '', description: '' };

  showReleaseModal = false;
  editingReleaseId: number | null = null;
  releaseForm = {
    project_id: 0,
    name: '',
    code: '',
    status_id: 0,
    owner_person_id: null as number | null,
    target_date: '',
    scope: '',
    release_notes_url: '',
    notes: ''
  };

  showCatalogModal = false;
  editingCatalogId: number | null = null;
  catalogForm = { category: 'environment_state', code: '', label: '', color: '#3B82F6', description: '' };

  showPersonModal = false;
  editingPersonId: number | null = null;
  personForm = { display_name: '', role_title: '', team: '', email: '' };

  showUserModal = false;
  editingUserId: number | null = null;
  userForm = {
    person_id: null as number | null,
    name: '',
    email: '',
    role: 'lead' as 'admin' | 'lead' | 'viewer',
    temporary_password: '',
    is_active: true
  };

  showResetPasswordModal = false;
  resetPasswordTarget: UserAccount | null = null;
  resetTempPassword = '';

  constructor(
    private apiService: ApiService,
    private toastService: ToastService,
    private filterStateService: FilterStateService,
    public authService: AuthService
  ) {}

  ngOnInit(): void {
    this.restoreFilterState();
    this.loadAllData();
  }

  restoreFilterState(): void {
    const saved = this.filterStateService.getSettingsState();
    this.activeTab = (saved.activeTab === 'users' && !this.authService.isAdmin()) ? 'projects' : (saved.activeTab || 'projects');
    this.releaseFilterProject = saved.releaseFilterProject || 'all';
    this.releaseSortColumn = saved.releaseSortColumn || 'id';
    this.releaseSortDirection = saved.releaseSortDirection || 'asc';
    this.unitFilterText = saved.unitFilterText || '';
    this.unitFilterProject = saved.unitFilterProject || 'all';
    this.unitFilterModule = saved.unitFilterModule || 'all';
    this.unitFilterRelease = saved.unitFilterRelease || 'all';
    this.unitSortColumn = saved.unitSortColumn || 'id';
    this.unitSortDirection = saved.unitSortDirection || 'asc';
  }

  saveFilterState(): void {
    this.filterStateService.saveSettingsState({
      activeTab: this.activeTab,
      releaseFilterProject: this.releaseFilterProject,
      releaseSortColumn: this.releaseSortColumn,
      releaseSortDirection: this.releaseSortDirection,
      unitFilterText: this.unitFilterText,
      unitFilterProject: this.unitFilterProject,
      unitFilterModule: this.unitFilterModule,
      unitFilterRelease: this.unitFilterRelease,
      unitSortColumn: this.unitSortColumn,
      unitSortDirection: this.unitSortDirection
    });
  }

  selectTab(tab: 'projects' | 'releases' | 'units' | 'catalogs' | 'people' | 'users'): void {
    this.activeTab = tab;
    this.saveFilterState();
  }

  onReleaseFilterProjectChange(): void {
    this.saveFilterState();
  }

  onUnitFilterChange(): void {
    this.saveFilterState();
  }

  onUnitFilterProjectChange(): void {
    const availModNames = this.filteredUnitModules.map(m => m.name);
    if (this.unitFilterModule !== 'all' && !availModNames.includes(this.unitFilterModule)) {
      this.unitFilterModule = 'all';
    }
    const availRelNames = this.filteredUnitReleasePackages.map(r => r.name);
    if (this.unitFilterRelease !== 'all' && !availRelNames.includes(this.unitFilterRelease)) {
      this.unitFilterRelease = 'all';
    }
    this.saveFilterState();
  }

  hasUnitFilters(): boolean {
    return !!this.unitFilterText || this.unitFilterProject !== 'all' || this.unitFilterModule !== 'all' || this.unitFilterRelease !== 'all';
  }

  resetUnitFilters(): void {
    this.filterStateService.resetUnitSettingsState();
    this.unitFilterText = '';
    this.unitFilterProject = 'all';
    this.unitFilterModule = 'all';
    this.unitFilterRelease = 'all';
  }

  unitSortColumn: string = 'id';
  unitSortDirection: 'asc' | 'desc' = 'asc';

  toggleUnitSort(column: string): void {
    if (this.unitSortColumn === column) {
      this.unitSortDirection = this.unitSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.unitSortColumn = column;
      this.unitSortDirection = 'asc';
    }
    this.saveFilterState();
  }

  releaseSortColumn: string = 'id';
  releaseSortDirection: 'asc' | 'desc' = 'asc';

  toggleReleaseSort(column: string): void {
    if (this.releaseSortColumn === column) {
      this.releaseSortDirection = this.releaseSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.releaseSortColumn = column;
      this.releaseSortDirection = 'asc';
    }
    this.saveFilterState();
  }

  loadAllData(): void {
    this.apiService.getReleaseItems().subscribe(res => this.items = res);
    this.apiService.getProjects().subscribe(res => this.projects = res);
    this.apiService.getModules().subscribe(res => this.modulesList = res);
    this.apiService.getReleases().subscribe(res => this.releases = res);
    this.apiService.getPeople().subscribe(res => this.people = res);
    this.apiService.getCatalogs().subscribe(res => this.catalogMap = res.catalogs || {});
    if (this.authService.isAdmin()) {
      this.apiService.getUsers().subscribe(res => this.users = res);
    }
  }

  get editableProjects(): Project[] {
    return this.projects.filter(p => this.authService.canEditProject(p));
  }

  get editableModules(): Module[] {
    return this.modulesList.filter(m => this.authService.canEditProjectId(m.project_id));
  }

  canEditItem(item: ReleaseItem): boolean {
    const projectId = item.project?.id || item.module?.project_id;
    return this.authService.canEditProjectId(projectId);
  }

  get availablePeopleForUser(): Person[] {
    const usedIds = new Set(
      this.users
        .filter(u => u.id !== this.editingUserId && u.person_id !== null)
        .map(u => Number(u.person_id))
    );
    return this.people.filter(p => !usedIds.has(Number(p.id)));
  }

  formatLedProjects(u: UserAccount): string {
    return (u.led_projects || []).map(p => p.name).join(', ');
  }

  get filteredUnitModules(): Module[] {
    if (this.unitFilterProject === 'all') {
      return this.modulesList;
    }
    const matchedProj = this.projects.find(p => p.name === this.unitFilterProject);
    if (!matchedProj) return this.modulesList;
    return this.modulesList.filter(m => m.project_id === matchedProj.id);
  }

  get filteredUnitReleasePackages(): Release[] {
    if (this.unitFilterProject === 'all') {
      return this.releases;
    }
    const matchedProj = this.projects.find(p => p.name === this.unitFilterProject);
    if (!matchedProj) return this.releases;
    return this.releases.filter(r => r.project_id === matchedProj.id);
  }

  get processedUnits(): ReleaseItem[] {
    let list = [...this.items];

    if (this.unitFilterText.trim()) {
      const q = this.unitFilterText.toLowerCase();
      list = list.filter(i =>
        i.title.toLowerCase().includes(q) ||
        (i.description && i.description.toLowerCase().includes(q))
      );
    }

    if (this.unitFilterProject !== 'all') {
      list = list.filter(i => i.project?.name === this.unitFilterProject || i.module?.project?.name === this.unitFilterProject);
    }

    if (this.unitFilterModule !== 'all') {
      list = list.filter(i => i.module?.name === this.unitFilterModule);
    }

    if (this.unitFilterRelease !== 'all') {
      list = list.filter(i => i.release?.name === this.unitFilterRelease || i.release?.code === this.unitFilterRelease);
    }

    list.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';
      switch (this.unitSortColumn) {
        case 'id':
          valA = a.id;
          valB = b.id;
          break;
        case 'title':
          valA = a.title || '';
          valB = b.title || '';
          break;
      }
      if (valA < valB) return this.unitSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.unitSortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }

  get processedReleases(): Release[] {
    let list = [...this.releases];
    if (this.releaseFilterProject !== 'all') {
      list = list.filter(r => r.project?.name === this.releaseFilterProject);
    }
    list.sort((a, b) => {
      let valA: any = '';
      let valB: any = '';
      switch (this.releaseSortColumn) {
        case 'id':
          valA = a.id;
          valB = b.id;
          break;
        case 'name':
          valA = a.name || '';
          valB = b.name || '';
          break;
      }
      if (valA < valB) return this.releaseSortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return this.releaseSortDirection === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }

  get availableUnitReleases(): Release[] {
    const selectedMod = this.modulesList.find(m => m.id === Number(this.unitForm.module_id));
    if (!selectedMod) return this.releases;
    return this.releases.filter(r => r.project_id === selectedMod.project_id);
  }

  onUnitModuleChange(): void {
    const avail = this.availableUnitReleases;
    if (avail.length > 0 && !avail.some(r => r.id === Number(this.unitForm.release_id))) {
      this.unitForm.release_id = avail[0].id;
    }
  }

  get catalogCategories(): string[] {
    return Object.keys(this.catalogMap);
  }

  getCategoryLabel(key: string): string {
    const labels: { [k: string]: string } = {
      'environment_state': 'Environment States',
      'activation_status': 'Client Activation Statuses',
      'priority': 'Priorities',
      'follow_up_status': 'Follow-up Statuses',
      'release_item_type': 'Release Item Types',
      'release_status': 'Release Package Statuses',
      'project_status': 'Project Statuses',
      'module_status': 'Module Statuses',
    };
    return labels[key] || key;
  }

  // --- RELEASE UNIT CRUD ---
  openUnitModal(item?: ReleaseItem): void {
    if (item) {
      this.editingUnitId = item.id;
      this.unitForm = {
        title: item.title,
        description: item.description || '',
        module_id: item.module_id,
        release_id: item.release_id,
        item_type_id: item.item_type_id,
        priority_id: item.priority_id,
        owner_person_id: item.owner_person_id || null,
        jira_key: item.jira_key || '',
      };
    } else {
      this.editingUnitId = null;
      this.unitForm = {
        title: '',
        description: '',
        module_id: this.editableModules[0]?.id || 0,
        release_id: this.releases[0]?.id || 0,
        item_type_id: this.catalogMap['release_item_type']?.[0]?.id || 0,
        priority_id: this.catalogMap['priority']?.[0]?.id || 0,
        owner_person_id: null,
        jira_key: '',
      };
    }
    this.onUnitModuleChange();
    this.showUnitModal = true;
  }

  saveUnit(): void {
    if (this.editingUnitId) {
      this.apiService.updateReleaseItem(this.editingUnitId, this.unitForm).subscribe(() => {
        this.showUnitModal = false;
        this.toastService.success('Release unit updated successfully!');
        this.loadAllData();
      });
    } else {
      const payload = { ...this.unitForm };
      this.apiService.createReleaseItem(payload).subscribe(() => {
        this.showUnitModal = false;
        this.toastService.success('New Release unit created successfully!');
        this.loadAllData();
      });
    }
  }

  deleteUnit(id: number): void {
    if (confirm('Are you sure you want to delete this Release Unit?')) {
      this.apiService.deleteReleaseItem(id).subscribe(() => {
        this.toastService.info('Release unit deleted');
        this.loadAllData();
      });
    }
  }

  // --- PROJECT CRUD ---
  getAdditionalEditors(p: Project): Person[] {
    return (p.editors || []).filter(e => Number(e.id) !== Number(p.owner_person_id));
  }

  formatAdditionalEditors(p: Project): string {
    return this.getAdditionalEditors(p).map(e => e.display_name).join(', ');
  }

  isProjectEditorSelected(personId: number): boolean {
    return this.projectForm.editor_person_ids.includes(Number(personId));
  }

  toggleProjectEditor(personId: number): void {
    const id = Number(personId);
    if (this.projectForm.editor_person_ids.includes(id)) {
      this.projectForm.editor_person_ids = this.projectForm.editor_person_ids.filter(x => x !== id);
    } else {
      this.projectForm.editor_person_ids = [...this.projectForm.editor_person_ids, id];
    }
  }

  openProjectModal(p?: Project): void {
    if (p) {
      this.editingProjectId = p.id;
      this.projectForm = {
        name: p.name,
        code: p.code,
        description: p.description || '',
        status_id: p.status_id,
        owner_person_id: p.owner_person_id || null,
        editor_person_ids: (p.editors || []).map(e => Number(e.id))
      };
    } else {
      this.editingProjectId = null;
      this.projectForm = {
        name: '',
        code: '',
        description: '',
        status_id: this.catalogMap['project_status']?.[0]?.id || 0,
        owner_person_id: this.people[0]?.id || null,
        editor_person_ids: []
      };
    }
    this.showProjectModal = true;
  }

  saveProject(): void {
    const payload = {
      ...this.projectForm,
      status_id: Number(this.projectForm.status_id),
      owner_person_id: this.projectForm.owner_person_id ? Number(this.projectForm.owner_person_id) : null,
      editor_person_ids: (this.projectForm.editor_person_ids || []).map(id => Number(id))
    };

    if (this.editingProjectId) {
      this.apiService.updateProject(this.editingProjectId, payload).subscribe({
        next: () => {
          this.showProjectModal = false;
          this.toastService.success('Project updated successfully!');
          this.authService.refreshMe().subscribe();
          this.loadAllData();
        },
        error: (err) => {
          const firstErr = err.error?.errors ? Object.values(err.error.errors)[0] : null;
          this.toastService.error(Array.isArray(firstErr) ? String(firstErr[0]) : (err.error?.message || 'Failed to update project.'));
        }
      });
    } else {
      this.apiService.createProject(payload).subscribe({
        next: () => {
          this.showProjectModal = false;
          this.toastService.success('New Project created successfully!');
          this.authService.refreshMe().subscribe();
          this.loadAllData();
        },
        error: (err) => {
          const firstErr = err.error?.errors ? Object.values(err.error.errors)[0] : null;
          this.toastService.error(Array.isArray(firstErr) ? String(firstErr[0]) : (err.error?.message || 'Failed to create project.'));
        }
      });
    }
  }

  // --- MODULE CRUD ---
  openModuleModal(m?: Module): void {
    if (m) {
      this.editingModuleId = m.id;
      this.moduleForm = { project_id: m.project_id, name: m.name, code: m.code, description: m.description || '' };
    } else {
      this.editingModuleId = null;
      this.moduleForm = { project_id: this.editableProjects[0]?.id || 0, name: '', code: '', description: '' };
    }
    this.showModuleModal = true;
  }

  saveModule(): void {
    const payload = {
      ...this.moduleForm,
      project_id: Number(this.moduleForm.project_id)
    };
    if (this.editingModuleId) {
      this.apiService.updateModule(this.editingModuleId, payload).subscribe(() => {
        this.showModuleModal = false;
        this.toastService.success('Module updated successfully!');
        this.loadAllData();
      });
    } else {
      this.apiService.createModule(payload).subscribe(() => {
        this.showModuleModal = false;
        this.toastService.success('New Module created successfully!');
        this.loadAllData();
      });
    }
  }

  deleteModule(id: number): void {
    if (confirm('Delete this module?')) {
      this.apiService.deleteModule(id).subscribe(() => {
        this.toastService.info('Module deleted');
        this.loadAllData();
      });
    }
  }

  // --- RELEASE CRUD ---
  openReleaseModal(r?: Release): void {
    if (r) {
      this.editingReleaseId = r.id;
      this.releaseForm = {
        project_id: r.project_id,
        name: r.name,
        code: r.code,
        status_id: r.status_id,
        owner_person_id: r.owner_person_id || null,
        target_date: r.target_date || '',
        scope: r.scope || '',
        release_notes_url: r.release_notes_url || '',
        notes: r.notes || ''
      };
    } else {
      this.editingReleaseId = null;
      this.releaseForm = {
        project_id: this.editableProjects[0]?.id || 0,
        name: '',
        code: '',
        status_id: this.catalogMap['release_status']?.[0]?.id || 0,
        owner_person_id: null,
        target_date: '',
        scope: '',
        release_notes_url: '',
        notes: ''
      };
    }
    this.showReleaseModal = true;
  }

  saveRelease(): void {
    if (this.editingReleaseId) {
      this.apiService.updateRelease(this.editingReleaseId, this.releaseForm).subscribe(() => {
        this.showReleaseModal = false;
        this.toastService.success('Release package updated successfully!');
        this.loadAllData();
      });
    } else {
      this.apiService.createRelease(this.releaseForm).subscribe(() => {
        this.showReleaseModal = false;
        this.toastService.success('New Release package created successfully!');
        this.loadAllData();
      });
    }
  }

  // --- SOFT DELETE CONFIRMATION ---
  showDeleteModal = false;
  deleteTargetType: 'unit' | 'project' | 'module' | 'release' | 'catalog' | 'person' | null = null;
  deleteTargetId: number | null = null;
  deleteTargetName: string = '';

  confirmDelete(type: 'unit' | 'project' | 'module' | 'release' | 'catalog' | 'person', id: number, name: string): void {
    this.deleteTargetType = type;
    this.deleteTargetId = id;
    this.deleteTargetName = name;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    this.showDeleteModal = false;
    this.deleteTargetType = null;
    this.deleteTargetId = null;
    this.deleteTargetName = '';
  }

  confirmSoftDelete(): void {
    if (!this.deleteTargetType || !this.deleteTargetId) return;

    const id = this.deleteTargetId;
    const type = this.deleteTargetType;

    switch (type) {
      case 'unit':
        this.apiService.deleteReleaseItem(id).subscribe(() => {
          this.toastService.info('Release unit soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
      case 'project':
        this.apiService.deleteProject(id).subscribe(() => {
          this.toastService.info('Project soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
      case 'module':
        this.apiService.deleteModule(id).subscribe(() => {
          this.toastService.info('Module soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
      case 'release':
        this.apiService.deleteRelease(id).subscribe(() => {
          this.toastService.info('Release package soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
      case 'catalog':
        this.apiService.deleteCatalogValue(id).subscribe(() => {
          this.toastService.info('Catalog value soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
      case 'person':
        this.apiService.deletePerson(id).subscribe(() => {
          this.toastService.info('Team member soft-deleted');
          this.closeDeleteModal();
          this.loadAllData();
        });
        break;
    }
  }

  // --- CATALOG CRUD ---
  openCatalogModal(c?: CatalogValue): void {
    if (c) {
      this.editingCatalogId = c.id;
      this.catalogForm = { category: c.category, code: c.code, label: c.label, color: c.color || '#3B82F6', description: c.description || '' };
    } else {
      this.editingCatalogId = null;
      this.catalogForm = { category: 'environment_state', code: '', label: '', color: '#3B82F6', description: '' };
    }
    this.showCatalogModal = true;
  }

  saveCatalog(): void {
    if (this.editingCatalogId) {
      this.apiService.updateCatalogValue(this.editingCatalogId, this.catalogForm).subscribe(() => {
        this.showCatalogModal = false;
        this.toastService.success('Catalog value updated successfully!');
        this.loadAllData();
      });
    } else {
      this.apiService.createCatalogValue(this.catalogForm).subscribe(() => {
        this.showCatalogModal = false;
        this.toastService.success('New Catalog value created successfully!');
        this.loadAllData();
      });
    }
  }

  // --- PERSON CRUD ---
  openPersonModal(p?: Person): void {
    if (p) {
      this.editingPersonId = p.id;
      this.personForm = { display_name: p.display_name, role_title: p.role_title || '', team: p.team || '', email: p.email || '' };
    } else {
      this.editingPersonId = null;
      this.personForm = { display_name: '', role_title: '', team: '', email: '' };
    }
    this.showPersonModal = true;
  }

  savePerson(): void {
    if (this.editingPersonId) {
      this.apiService.updatePerson(this.editingPersonId, this.personForm).subscribe(() => {
        this.showPersonModal = false;
        this.toastService.success('Team member updated successfully!');
        this.loadAllData();
      });
    } else {
      this.apiService.createPerson(this.personForm).subscribe(() => {
        this.showPersonModal = false;
        this.toastService.success('New Team member added successfully!');
        this.loadAllData();
      });
    }
  }

  // --- USER ACCOUNTS CRUD (ADMIN ONLY) ---
  generateTempPassword(target: 'create' | 'reset'): void {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
    let pwd = '';
    for (let i = 0; i < 12; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (target === 'create') {
      this.userForm.temporary_password = pwd;
    } else {
      this.resetTempPassword = pwd;
    }
  }

  copyToClipboard(text: string): void {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      this.toastService.info('Temporary password copied to clipboard.');
    });
  }

  onUserPersonSelect(): void {
    if (!this.userForm.person_id) return;
    const person = this.people.find(p => Number(p.id) === Number(this.userForm.person_id));
    if (person) {
      if (!this.userForm.name) this.userForm.name = person.display_name;
      if (person.email) this.userForm.email = person.email;
    }
  }

  openCreateUserModal(): void {
    this.editingUserId = null;
    this.userForm = {
      person_id: null,
      name: '',
      email: '',
      role: 'lead',
      temporary_password: '',
      is_active: true
    };
    this.generateTempPassword('create');
    this.showUserModal = true;
  }

  openEditUserModal(u: UserAccount): void {
    this.editingUserId = u.id;
    this.userForm = {
      person_id: u.person_id,
      name: u.name,
      email: u.email,
      role: u.role,
      temporary_password: '',
      is_active: u.is_active
    };
    this.showUserModal = true;
  }

  saveUser(): void {
    if (!this.userForm.email.trim() || !this.userForm.name.trim()) {
      this.toastService.error('Name and corporate email are required.');
      return;
    }

    if (this.editingUserId) {
      const payload = {
        person_id: this.userForm.person_id,
        name: this.userForm.name.trim(),
        email: this.userForm.email.trim(),
        role: this.userForm.role,
        is_active: this.userForm.is_active
      };
      this.apiService.updateUser(this.editingUserId, payload).subscribe({
        next: () => {
          this.showUserModal = false;
          this.toastService.success('User account updated successfully!');
          this.loadAllData();
        },
        error: (err) => {
          this.toastService.error(err.error?.message || 'Failed to update user account.');
        }
      });
    } else {
      if (this.userForm.temporary_password.length < 8) {
        this.toastService.error('Temporary password must be at least 8 characters.');
        return;
      }
      this.apiService.createUser({
        person_id: this.userForm.person_id,
        name: this.userForm.name.trim(),
        email: this.userForm.email.trim(),
        role: this.userForm.role,
        temporary_password: this.userForm.temporary_password,
        is_active: true
      }).subscribe({
        next: () => {
          this.showUserModal = false;
          this.toastService.success('User account created with temporary password!');
          this.loadAllData();
        },
        error: (err) => {
          const firstErr = err.error?.errors ? Object.values(err.error.errors)[0] : null;
          this.toastService.error(Array.isArray(firstErr) ? String(firstErr[0]) : (err.error?.message || 'Failed to create user account.'));
        }
      });
    }
  }

  openResetPasswordModal(u: UserAccount): void {
    this.resetPasswordTarget = u;
    this.generateTempPassword('reset');
    this.showResetPasswordModal = true;
  }

  submitResetPassword(): void {
    if (!this.resetPasswordTarget || this.resetTempPassword.length < 8) {
      this.toastService.error('Temporary password must be at least 8 characters.');
      return;
    }
    this.apiService.resetUserPassword(this.resetPasswordTarget.id, this.resetTempPassword).subscribe({
      next: () => {
        this.showResetPasswordModal = false;
        this.toastService.success(`Temporary password reset for ${this.resetPasswordTarget?.name}.`);
        this.loadAllData();
      },
      error: (err) => {
        this.toastService.error(err.error?.message || 'Failed to reset password.');
      }
    });
  }
}
