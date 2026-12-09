<template>
  <!-- 组织机构授权：独立搜索 + 勾选树（默认收起） -->
  <el-dialog
    v-dialogDrag
    :title="menuAuthTitle"
    :visible.sync="openMenu"
    width="720px"
    top="8vh"
    custom-class="hc-org-auth-dialog"
    append-to-body
    :modal="false"
    :close-on-click-modal="false"
  >
    <div class="hc-org-auth-pane">
      <div class="user-auth-pane-toolbar">
        <el-input
          v-model="menuFilterText"
          size="mini"
          clearable
          placeholder="搜索菜单"
          prefix-icon="el-icon-search"
          class="hc-org-auth-search"
        />
        <span class="hc-org-auth-count">{{ selectedCount }} 项已选</span>
        <el-button size="mini" @click="handleMenuSelectAll(true)">全选</el-button>
        <el-button size="mini" @click="handleMenuSelectAll(false)">取消</el-button>
        <el-checkbox v-model="menuParentChildLinked" style="margin-left: 4px;">父子联动</el-checkbox>
      </div>
      <div class="hc-org-auth-tree-wrap">
        <el-tree
          ref="menuTree"
          class="hc-org-auth-tree"
          :data="menuOptions"
          node-key="menuId"
          show-checkbox
          :props="{ label: 'menuName', children: 'children' }"
          :default-expand-all="false"
          :expand-on-click-node="false"
          :check-strictly="!menuParentChildLinked"
          :filter-node-method="filterNode"
          empty-text="暂无菜单"
          @check="syncCheckedFromTree"
          @node-expand="handleMenuNodeExpand"
        />
      </div>
    </div>
    <div slot="footer" class="dialog-footer hc-org-auth-footer">
      <el-button type="primary" icon="el-icon-check" class="spd-btn spd-btn--primary" @click="submitMenuForm">保 存</el-button>
      <el-button icon="el-icon-close" class="spd-btn spd-btn--secondary" @click="openMenu = false">取 消</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'
import { toMenuIdNumbers } from '@/utils/menuAuthUtils'

export default {
  name: 'HcCustomerMenuDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'HcCustomer')],
  inheritAttrs: false,
  data() {
    return {
      menuFilterText: '',
      syncingTree: false
    }
  },
  computed: {
    menuAuthTitle() {
      const form = this.menuForm || {}
      const code = form.customerId || '-'
      const name = form.customerName || '-'
      return `授权 机构编码 ${code} 机构名称 ${name}`
    },
    selectedCount() {
      return (this.menuSelectedIds || []).length
    }
  },
  watch: {
    openMenu(val) {
      if (val) {
        this.menuFilterText = ''
        this.$nextTick(() => this.applyCheckedToTree())
      }
    },
    menuOptions: {
      deep: false,
      handler(list) {
        if (list && list.length) {
          this.$nextTick(() => this.applyCheckedToTree())
        }
      }
    },
    menuSelectedIds() {
      if (this.syncingTree) return
      this.$nextTick(() => this.applyCheckedToTree())
    },
    menuFilterText(val) {
      const tree = this.$refs.menuTree
      if (tree) tree.filter(val == null ? '' : String(val).trim())
    },
    menuParentChildLinked() {
      // check-strictly 切换后需重挂勾选状态
      this.$nextTick(() => this.applyCheckedToTree())
    }
  },
  methods: {
    filterNode(value, data) {
      if (!value) return true
      const name = data && data.menuName != null ? String(data.menuName) : ''
      return name.toLowerCase().indexOf(String(value).toLowerCase()) !== -1
    },
    /** 同级手风琴：展开某节点时收起同级其它已展开节点（一级/二级同理） */
    handleMenuNodeExpand(data, node) {
      if (!node || !node.parent) return
      const siblings = node.parent.childNodes || []
      siblings.forEach(sibling => {
        if (sibling !== node && sibling.expanded) {
          sibling.expanded = false
          // 收起同级时一并收起其子孙，避免残留展开态
          this.collapseTreeNodeDeep(sibling)
        }
      })
    },
    collapseTreeNodeDeep(node) {
      if (!node) return
      node.expanded = false
      const children = node.childNodes || []
      children.forEach(child => this.collapseTreeNodeDeep(child))
    },
    applyCheckedToTree() {
      const tree = this.$refs.menuTree
      if (!tree || typeof tree.setCheckedKeys !== 'function') return
      const keys = toMenuIdNumbers(this.menuSelectedIds || [])
      this.syncingTree = true
      tree.setCheckedKeys(keys)
      this.$nextTick(() => {
        this.syncingTree = false
      })
    },
    syncCheckedFromTree() {
      const tree = this.$refs.menuTree
      if (!tree) return
      this.syncingTree = true
      // 半选父节点也写入，便于侧栏目录可见；后端保存时还会再展开子孙
      const checked = tree.getCheckedKeys() || []
      const half = this.menuParentChildLinked ? (tree.getHalfCheckedKeys() || []) : []
      this.menuSelectedIds = toMenuIdNumbers([].concat(checked, half))
      this.$nextTick(() => {
        this.syncingTree = false
      })
    },
    handleMenuSelectAll(v) {
      if (v) {
        this.menuSelectedIds = toMenuIdNumbers(this.collectAllMenuIds(this.menuOptions))
      } else {
        this.menuSelectedIds = []
      }
      this.$nextTick(() => this.applyCheckedToTree())
    }
  }
}
</script>

<style>
.hc-org-auth-dialog.el-dialog {
  width: 720px !important;
  height: 640px !important;
  max-height: 640px !important;
  margin: 0 !important;
  display: flex !important;
  flex-direction: column;
  box-shadow: 0 8px 28px rgba(16, 24, 40, 0.18);
  border: 1px solid #e8ecf1;
  border-radius: 8px;
  overflow: hidden;
  top: 8vh;
  left: 50%;
  transform: translateX(-50%);
}

.hc-org-auth-dialog .el-dialog__header {
  flex-shrink: 0;
  padding: 14px 16px;
  border-bottom: 1px solid var(--spd-side-theme, #2C569A);
  background: var(--spd-side-theme, #2C569A);
  cursor: move;
  user-select: none;
}

.hc-org-auth-dialog .el-dialog__title {
  font-size: 16px;
  font-weight: 600;
  color: var(--spd-side-theme-on, #fff);
  line-height: 1.4;
}

.hc-org-auth-dialog .el-dialog__headerbtn {
  top: 14px;
  right: 16px;
}

.hc-org-auth-dialog .el-dialog__headerbtn .el-dialog__close {
  color: var(--spd-side-theme-on, #fff);
  opacity: 0.85;
  font-size: 16px;
}

.hc-org-auth-dialog .el-dialog__headerbtn:hover .el-dialog__close {
  color: var(--spd-side-theme-on, #fff);
  opacity: 1;
}

.hc-org-auth-dialog .el-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  height: auto !important;
  max-height: none !important;
  overflow: hidden;
  padding: 10px 16px 4px;
  display: flex;
  flex-direction: column;
}

.hc-org-auth-dialog .el-dialog__footer {
  flex-shrink: 0;
  padding: 10px 16px 14px;
  border-top: 1px solid #EBEEF5;
  background: #fff;
  text-align: center !important;
  display: flex !important;
  justify-content: center !important;
  align-items: center;
}

.hc-org-auth-dialog .el-dialog__footer .dialog-footer,
.hc-org-auth-dialog .el-dialog__footer .hc-org-auth-footer {
  display: flex !important;
  justify-content: center !important;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin: 0 auto;
  float: none !important;
  text-align: center;
}

.hc-org-auth-dialog .hc-org-auth-pane {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}

.hc-org-auth-dialog .user-auth-pane-toolbar {
  flex-shrink: 0;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.hc-org-auth-dialog .hc-org-auth-search {
  width: 200px;
}

.hc-org-auth-dialog .hc-org-auth-search .el-input__inner {
  height: 28px;
  line-height: 28px;
}

.hc-org-auth-dialog .hc-org-auth-count {
  min-width: 64px;
  font-size: 13px;
  color: #606266;
}

.hc-org-auth-dialog .hc-org-auth-tree-wrap {
  flex: 1;
  min-height: 0;
  overflow: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 6px 4px;
  background: #fff;
}

.hc-org-auth-dialog .hc-org-auth-tree {
  background: transparent;
}

.hc-org-auth-dialog .hc-org-auth-tree >>> .el-tree-node__content {
  height: 32px;
}
</style>
